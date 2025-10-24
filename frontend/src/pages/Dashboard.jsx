import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import axios from "axios";
import { API } from "@/App";
import { toast } from "sonner";
import { LogOut, Calendar, Users, FileDown, CalendarDays } from "lucide-react";
import InputDinas from "@/components/InputDinas";
import TabelDinas from "@/components/TabelDinas";
import ManajemenPegawai from "@/components/ManajemenPegawai";
import ManajemenHariLibur from "@/components/ManajemenHariLibur";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export default function Dashboard({ admin, onLogout }) {
  const [bulan, setBulan] = useState(new Date().getMonth() + 1);
  const [tahun, setTahun] = useState(new Date().getFullYear());
  const [pegawaiList, setPegawaiList] = useState([]);
  const [dinasRecords, setDinasRecords] = useState([]);
  const [hariLiburList, setHariLiburList] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchPegawai();
  }, []);

  useEffect(() => {
    fetchDinasRecords();
    fetchHariLibur();
  }, [bulan, tahun]);

  const fetchPegawai = async () => {
    try {
      const response = await axios.get(`${API}/pegawai`);
      setPegawaiList(response.data);
    } catch (error) {
      console.error("Error fetching pegawai:", error);
    }
  };

  const fetchDinasRecords = async () => {
    try {
      const response = await axios.get(`${API}/dinas?bulan=${bulan}&tahun=${tahun}`);
      setDinasRecords(response.data);
    } catch (error) {
      console.error("Error fetching dinas records:", error);
    }
  };

  const fetchHariLibur = async () => {
    try {
      const response = await axios.get(`${API}/hari-libur?tahun=${tahun}`);
      setHariLiburList(response.data);
    } catch (error) {
      console.error("Error fetching hari libur:", error);
    }
  };

  const handleExportExcel = async () => {
    setLoading(true);
    try {
      const response = await axios.get(
        `${API}/export-excel?bulan=${bulan}&tahun=${tahun}`,
        { responseType: "blob" }
      );
      
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `uang_makan_${bulan}_${tahun}.xlsx`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      
      toast.success("File Excel berhasil diunduh!");
    } catch (error) {
      toast.error("Gagal mengekspor data");
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const namaBulan = [
    "Januari", "Februari", "Maret", "April", "Mei", "Juni",
    "Juli", "Agustus", "September", "Oktober", "November", "Desember"
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-slate-100">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg flex items-center justify-center">
                <Calendar className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-800">Sistem Uang Makan PNS</h1>
                <p className="text-sm text-gray-600">Selamat datang, {admin.nama}</p>
              </div>
            </div>
            <Button
              onClick={onLogout}
              variant="outline"
              data-testid="logout-button"
              className="flex items-center space-x-2 hover:bg-red-50 hover:text-red-600 hover:border-red-300"
            >
              <LogOut className="w-4 h-4" />
              <span>Logout</span>
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Period Selector */}
        <Card className="mb-6 shadow-lg border-0">
          <CardContent className="pt-6">
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center space-x-2">
                <CalendarDays className="w-5 h-5 text-blue-600" />
                <span className="font-semibold text-gray-700">Periode:</span>
              </div>
              <Select value={bulan.toString()} onValueChange={(val) => setBulan(parseInt(val))}>
                <SelectTrigger className="w-[180px]" data-testid="bulan-select">
                  <SelectValue placeholder="Pilih Bulan" />
                </SelectTrigger>
                <SelectContent>
                  {namaBulan.map((nama, index) => (
                    <SelectItem key={index + 1} value={(index + 1).toString()}>
                      {nama}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={tahun.toString()} onValueChange={(val) => setTahun(parseInt(val))}>
                <SelectTrigger className="w-[150px]" data-testid="tahun-select">
                  <SelectValue placeholder="Pilih Tahun" />
                </SelectTrigger>
                <SelectContent>
                  {[2024, 2025, 2026, 2027, 2028].map((year) => (
                    <SelectItem key={year} value={year.toString()}>
                      {year}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <div className="ml-auto">
                <Button
                  onClick={handleExportExcel}
                  data-testid="export-excel-button"
                  disabled={loading}
                  className="bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700"
                >
                  <FileDown className="w-4 h-4 mr-2" />
                  {loading ? "Mengunduh..." : "Export Excel"}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Tabs */}
        <Tabs defaultValue="dinas" className="space-y-6">
          <TabsList className="grid w-full grid-cols-4 bg-white shadow-md h-12">
            <TabsTrigger value="dinas" data-testid="tab-dinas" className="data-[state=active]:bg-blue-100 data-[state=active]:text-blue-700">
              <Calendar className="w-4 h-4 mr-2" />
              Input Dinas
            </TabsTrigger>
            <TabsTrigger value="tabel" data-testid="tab-tabel" className="data-[state=active]:bg-blue-100 data-[state=active]:text-blue-700">
              <CalendarDays className="w-4 h-4 mr-2" />
              Tabel Dinas
            </TabsTrigger>
            <TabsTrigger value="pegawai" data-testid="tab-pegawai" className="data-[state=active]:bg-blue-100 data-[state=active]:text-blue-700">
              <Users className="w-4 h-4 mr-2" />
              Pegawai
            </TabsTrigger>
            <TabsTrigger value="libur" data-testid="tab-libur" className="data-[state=active]:bg-blue-100 data-[state=active]:text-blue-700">
              <Calendar className="w-4 h-4 mr-2" />
              Hari Libur
            </TabsTrigger>
          </TabsList>

          <TabsContent value="dinas">
            <InputDinas
              admin={admin}
              pegawaiList={pegawaiList}
              onSuccess={fetchDinasRecords}
            />
          </TabsContent>

          <TabsContent value="tabel">
            <TabelDinas
              bulan={bulan}
              tahun={tahun}
              pegawaiList={pegawaiList}
              dinasRecords={dinasRecords}
              hariLiburList={hariLiburList}
            />
          </TabsContent>

          <TabsContent value="pegawai">
            <ManajemenPegawai
              pegawaiList={pegawaiList}
              onUpdate={fetchPegawai}
            />
          </TabsContent>

          <TabsContent value="libur">
            <ManajemenHariLibur
              tahun={tahun}
              hariLiburList={hariLiburList}
              onUpdate={fetchHariLibur}
            />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}