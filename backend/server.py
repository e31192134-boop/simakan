from fastapi import FastAPI, APIRouter, HTTPException
from fastapi.responses import StreamingResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional
import uuid
from datetime import datetime, timezone
from openpyxl import Workbook
from openpyxl.styles import PatternFill, Font, Alignment, Border, Side
from io import BytesIO
import calendar

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Define Models
class Admin(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    nip: str
    nama: str

class AdminLogin(BaseModel):
    nip: str

class Pegawai(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    nip: str
    nama: str
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class PegawaiCreate(BaseModel):
    nip: str
    nama: str

class DinasRecord(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    pegawai_id: str
    tanggal: str  # Format: YYYY-MM-DD
    status: str  # luar_kota, dalam_kota, cuti
    bulan: int
    tahun: int
    created_by: str
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class DinasRecordCreate(BaseModel):
    pegawai_ids: List[str]
    tanggal: str
    status: str
    created_by: str

class HariLibur(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    tanggal: str  # Format: YYYY-MM-DD
    keterangan: str
    tahun: int
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class HariLiburCreate(BaseModel):
    tanggal: str
    keterangan: str

# Auth endpoints
@api_router.post("/auth/login", response_model=Admin)
async def login(input: AdminLogin):
    admin = await db.admins.find_one({"nip": input.nip}, {"_id": 0})
    if not admin:
        # Auto create admin if not exists
        new_admin = Admin(nip=input.nip, nama=f"Admin {input.nip}")
        await db.admins.insert_one(new_admin.model_dump())
        return new_admin
    return Admin(**admin)

# Pegawai endpoints
@api_router.get("/pegawai", response_model=List[Pegawai])
async def get_pegawai():
    pegawai_list = await db.pegawai.find({}, {"_id": 0}).to_list(1000)
    return pegawai_list

@api_router.post("/pegawai", response_model=Pegawai)
async def create_pegawai(input: PegawaiCreate):
    # Check if NIP already exists
    existing = await db.pegawai.find_one({"nip": input.nip})
    if existing:
        raise HTTPException(status_code=400, detail="NIP sudah terdaftar")
    
    pegawai = Pegawai(**input.model_dump())
    await db.pegawai.insert_one(pegawai.model_dump())
    return pegawai

# Dinas endpoints
@api_router.post("/dinas")
async def create_dinas_records(input: DinasRecordCreate):
    tanggal_obj = datetime.fromisoformat(input.tanggal)
    bulan = tanggal_obj.month
    tahun = tanggal_obj.year
    
    records = []
    for pegawai_id in input.pegawai_ids:
        # Check if record already exists for this pegawai and date
        existing = await db.dinas_records.find_one({
            "pegawai_id": pegawai_id,
            "tanggal": input.tanggal
        })
        
        if existing:
            # Update existing record
            await db.dinas_records.update_one(
                {"pegawai_id": pegawai_id, "tanggal": input.tanggal},
                {"$set": {"status": input.status, "created_by": input.created_by}}
            )
        else:
            # Create new record
            record = DinasRecord(
                pegawai_id=pegawai_id,
                tanggal=input.tanggal,
                status=input.status,
                bulan=bulan,
                tahun=tahun,
                created_by=input.created_by
            )
            await db.dinas_records.insert_one(record.model_dump())
            records.append(record)
    
    return {"message": "Data dinas berhasil disimpan", "count": len(input.pegawai_ids)}

@api_router.get("/dinas")
async def get_dinas_records(bulan: int, tahun: int):
    records = await db.dinas_records.find(
        {"bulan": bulan, "tahun": tahun},
        {"_id": 0}
    ).to_list(10000)
    return records

# Hari Libur endpoints
@api_router.post("/hari-libur", response_model=HariLibur)
async def create_hari_libur(input: HariLiburCreate):
    tanggal_obj = datetime.fromisoformat(input.tanggal)
    tahun = tanggal_obj.year
    
    # Check if already exists
    existing = await db.hari_libur.find_one({"tanggal": input.tanggal})
    if existing:
        raise HTTPException(status_code=400, detail="Tanggal libur sudah terdaftar")
    
    hari_libur = HariLibur(
        tanggal=input.tanggal,
        keterangan=input.keterangan,
        tahun=tahun
    )
    await db.hari_libur.insert_one(hari_libur.model_dump())
    return hari_libur

@api_router.get("/hari-libur")
async def get_hari_libur(tahun: int):
    libur_list = await db.hari_libur.find(
        {"tahun": tahun},
        {"_id": 0}
    ).to_list(1000)
    return libur_list

@api_router.delete("/hari-libur/{libur_id}")
async def delete_hari_libur(libur_id: str):
    result = await db.hari_libur.delete_one({"id": libur_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Hari libur tidak ditemukan")
    return {"message": "Hari libur berhasil dihapus"}

# Export Excel endpoint
@api_router.get("/export-excel")
async def export_excel(bulan: int, tahun: int):
    # Get all pegawai
    pegawai_list = await db.pegawai.find({}, {"_id": 0}).to_list(1000)
    
    # Get dinas records for this month
    dinas_records = await db.dinas_records.find(
        {"bulan": bulan, "tahun": tahun},
        {"_id": 0}
    ).to_list(10000)
    
    # Get hari libur for this year
    hari_libur_list = await db.hari_libur.find(
        {"tahun": tahun},
        {"_id": 0}
    ).to_list(1000)
    hari_libur_dates = {hl["tanggal"] for hl in hari_libur_list}
    
    # Create workbook
    wb = Workbook()
    ws = wb.active
    ws.title = f"Uang Makan {bulan}-{tahun}"
    
    # Get number of days in month
    num_days = calendar.monthrange(tahun, bulan)[1]
    
    # Styles
    header_fill = PatternFill(start_color="366092", end_color="366092", fill_type="solid")
    header_font = Font(bold=True, color="FFFFFF")
    center_alignment = Alignment(horizontal="center", vertical="center")
    border = Border(
        left=Side(style='thin'),
        right=Side(style='thin'),
        top=Side(style='thin'),
        bottom=Side(style='thin')
    )
    
    # Color fills for status
    luar_kota_fill = PatternFill(start_color="4A90E2", end_color="4A90E2", fill_type="solid")  # Blue
    dalam_kota_fill = PatternFill(start_color="FF69B4", end_color="FF69B4", fill_type="solid")  # Pink
    cuti_fill = PatternFill(start_color="FFD700", end_color="FFD700", fill_type="solid")  # Yellow
    libur_fill = PatternFill(start_color="FF4444", end_color="FF4444", fill_type="solid")  # Red
    
    # Headers
    ws.merge_cells('A1:A2')
    ws['A1'] = 'Nama Pegawai'
    ws['A1'].fill = header_fill
    ws['A1'].font = header_font
    ws['A1'].alignment = center_alignment
    ws['A1'].border = border
    
    # Date headers
    for day in range(1, num_days + 1):
        col = day + 1
        ws.merge_cells(start_row=1, start_column=col, end_row=2, end_column=col)
        cell = ws.cell(row=1, column=col, value=day)
        cell.fill = header_fill
        cell.font = header_font
        cell.alignment = center_alignment
        cell.border = border
    
    # Create dinas lookup dict
    dinas_lookup = {}
    for record in dinas_records:
        key = f"{record['pegawai_id']}_{record['tanggal']}"
        dinas_lookup[key] = record['status']
    
    # Fill pegawai data
    row = 3
    for pegawai in pegawai_list:
        ws.cell(row=row, column=1, value=pegawai['nama'])
        ws.cell(row=row, column=1).border = border
        ws.cell(row=row, column=1).alignment = Alignment(vertical="center")
        
        for day in range(1, num_days + 1):
            col = day + 1
            date_str = f"{tahun}-{bulan:02d}-{day:02d}"
            date_obj = datetime(tahun, bulan, day)
            
            cell = ws.cell(row=row, column=col)
            cell.border = border
            cell.alignment = center_alignment
            
            # Check if it's weekend (Saturday=5, Sunday=6)
            if date_obj.weekday() in [5, 6]:
                cell.fill = libur_fill
                cell.value = "Libur"
            # Check if it's hari libur nasional
            elif date_str in hari_libur_dates:
                cell.fill = libur_fill
                cell.value = "Libur"
            else:
                # Check dinas record
                key = f"{pegawai['id']}_{date_str}"
                if key in dinas_lookup:
                    status = dinas_lookup[key]
                    if status == "luar_kota":
                        cell.fill = luar_kota_fill
                        cell.value = "LK"
                    elif status == "dalam_kota":
                        cell.fill = dalam_kota_fill
                        cell.value = "DK"
                    elif status == "cuti":
                        cell.fill = cuti_fill
                        cell.value = "Cuti"
        
        row += 1
    
    # Adjust column widths
    ws.column_dimensions['A'].width = 30
    for day in range(1, num_days + 1):
        col_letter = ws.cell(row=1, column=day + 1).column_letter
        ws.column_dimensions[col_letter].width = 5
    
    # Save to BytesIO
    output = BytesIO()
    wb.save(output)
    output.seek(0)
    
    # Return as streaming response
    headers = {
        'Content-Disposition': f'attachment; filename="uang_makan_{bulan}_{tahun}.xlsx"'
    }
    return StreamingResponse(
        output,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers=headers
    )

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()