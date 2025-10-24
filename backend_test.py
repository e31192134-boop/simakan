import requests
import sys
import json
from datetime import datetime, timedelta

class PNSSystemTester:
    def __init__(self, base_url="https://simpeg-uang-makan.preview.emergentagent.com"):
        self.base_url = base_url
        self.tests_run = 0
        self.tests_passed = 0
        self.admin_data = None
        self.pegawai_data = []
        self.dinas_records = []
        self.hari_libur_data = []

    def run_test(self, name, method, endpoint, expected_status, data=None, params=None):
        """Run a single API test"""
        url = f"{self.base_url}/api/{endpoint}"
        headers = {'Content-Type': 'application/json'}

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, params=params)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    return success, response.json() if response.content else {}
                except:
                    return success, {}
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                try:
                    error_detail = response.json()
                    print(f"   Error: {error_detail}")
                except:
                    print(f"   Response: {response.text}")

            return success, {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def test_login(self, nip="197001011990031001"):
        """Test login and auto-create admin"""
        success, response = self.run_test(
            "Login with NIP (auto-create admin)",
            "POST",
            "auth/login",
            200,
            data={"nip": nip}
        )
        if success:
            self.admin_data = response
            print(f"   Admin created/logged in: {response.get('nama', 'Unknown')}")
            return True
        return False

    def test_create_pegawai(self, nip, nama):
        """Create a pegawai"""
        success, response = self.run_test(
            f"Create Pegawai - {nama}",
            "POST",
            "pegawai",
            200,
            data={"nip": nip, "nama": nama}
        )
        if success:
            self.pegawai_data.append(response)
            print(f"   Pegawai created: {response.get('nama')} ({response.get('nip')})")
            return response.get('id')
        return None

    def test_get_pegawai(self):
        """Get all pegawai"""
        success, response = self.run_test(
            "Get All Pegawai",
            "GET",
            "pegawai",
            200
        )
        if success:
            print(f"   Found {len(response)} pegawai")
            return response
        return []

    def test_create_dinas_record(self, pegawai_ids, tanggal, status):
        """Create dinas records"""
        success, response = self.run_test(
            f"Create Dinas Record - {status} on {tanggal}",
            "POST",
            "dinas",
            200,
            data={
                "pegawai_ids": pegawai_ids,
                "tanggal": tanggal,
                "status": status,
                "created_by": self.admin_data.get('nip') if self.admin_data else "test_admin"
            }
        )
        if success:
            print(f"   Created dinas records for {len(pegawai_ids)} pegawai")
            return True
        return False

    def test_get_dinas_records(self, bulan, tahun):
        """Get dinas records for a month"""
        success, response = self.run_test(
            f"Get Dinas Records - {bulan}/{tahun}",
            "GET",
            "dinas",
            200,
            params={"bulan": bulan, "tahun": tahun}
        )
        if success:
            print(f"   Found {len(response)} dinas records")
            return response
        return []

    def test_create_hari_libur(self, tanggal, keterangan):
        """Create hari libur"""
        success, response = self.run_test(
            f"Create Hari Libur - {keterangan}",
            "POST",
            "hari-libur",
            200,
            data={"tanggal": tanggal, "keterangan": keterangan}
        )
        if success:
            self.hari_libur_data.append(response)
            print(f"   Hari libur created: {response.get('keterangan')}")
            return response.get('id')
        return None

    def test_get_hari_libur(self, tahun):
        """Get hari libur for a year"""
        success, response = self.run_test(
            f"Get Hari Libur - {tahun}",
            "GET",
            "hari-libur",
            200,
            params={"tahun": tahun}
        )
        if success:
            print(f"   Found {len(response)} hari libur")
            return response
        return []

    def test_delete_hari_libur(self, libur_id):
        """Delete hari libur"""
        success, response = self.run_test(
            "Delete Hari Libur",
            "DELETE",
            f"hari-libur/{libur_id}",
            200
        )
        return success

    def test_export_excel(self, bulan, tahun):
        """Test Excel export"""
        url = f"{self.base_url}/api/export-excel"
        params = {"bulan": bulan, "tahun": tahun}
        
        self.tests_run += 1
        print(f"\n🔍 Testing Excel Export - {bulan}/{tahun}...")
        print(f"   URL: {url}")
        
        try:
            response = requests.get(url, params=params)
            success = response.status_code == 200
            
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                print(f"   Content-Type: {response.headers.get('content-type', 'Unknown')}")
                print(f"   Content-Length: {len(response.content)} bytes")
                return True
            else:
                print(f"❌ Failed - Status: {response.status_code}")
                return False
                
        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False

def main():
    print("🚀 Starting PNS Meal Allowance System Backend Tests")
    print("=" * 60)
    
    tester = PNSSystemTester()
    
    # Test 1: Login/Admin Creation
    if not tester.test_login():
        print("❌ Login failed, stopping tests")
        return 1

    # Test 2: Create multiple pegawai
    pegawai_test_data = [
        ("197001011990031002", "Budi Santoso"),
        ("197001011990031003", "Siti Nurhaliza"),
        ("197001011990031004", "Ahmad Rahman")
    ]
    
    pegawai_ids = []
    for nip, nama in pegawai_test_data:
        pegawai_id = tester.test_create_pegawai(nip, nama)
        if pegawai_id:
            pegawai_ids.append(pegawai_id)

    # Test 3: Get all pegawai
    all_pegawai = tester.test_get_pegawai()
    if not all_pegawai:
        print("❌ No pegawai found, stopping tests")
        return 1

    # Update pegawai_ids from actual data
    pegawai_ids = [p['id'] for p in all_pegawai]

    # Test 4: Create dinas records for current month
    current_date = datetime.now()
    test_dates = [
        (current_date.strftime("%Y-%m-%d"), "luar_kota"),
        ((current_date + timedelta(days=1)).strftime("%Y-%m-%d"), "dalam_kota"),
        ((current_date + timedelta(days=2)).strftime("%Y-%m-%d"), "cuti")
    ]

    for tanggal, status in test_dates:
        # Test with different combinations of pegawai
        if status == "luar_kota":
            test_pegawai = pegawai_ids[:2]  # First 2 pegawai
        elif status == "dalam_kota":
            test_pegawai = pegawai_ids[1:3]  # Middle pegawai
        else:  # cuti
            test_pegawai = [pegawai_ids[0]]  # First pegawai only
            
        tester.test_create_dinas_record(test_pegawai, tanggal, status)

    # Test 5: Get dinas records
    dinas_records = tester.test_get_dinas_records(current_date.month, current_date.year)

    # Test 6: Create hari libur
    libur_test_data = [
        ((current_date + timedelta(days=10)).strftime("%Y-%m-%d"), "Hari Libur Test 1"),
        ((current_date + timedelta(days=15)).strftime("%Y-%m-%d"), "Hari Libur Test 2")
    ]

    libur_ids = []
    for tanggal, keterangan in libur_test_data:
        libur_id = tester.test_create_hari_libur(tanggal, keterangan)
        if libur_id:
            libur_ids.append(libur_id)

    # Test 7: Get hari libur
    hari_libur_list = tester.test_get_hari_libur(current_date.year)

    # Test 8: Excel export
    tester.test_export_excel(current_date.month, current_date.year)

    # Test 9: Delete hari libur (cleanup)
    if libur_ids:
        tester.test_delete_hari_libur(libur_ids[0])

    # Print final results
    print("\n" + "=" * 60)
    print(f"📊 Final Results: {tester.tests_passed}/{tester.tests_run} tests passed")
    
    if tester.tests_passed == tester.tests_run:
        print("🎉 All tests passed!")
        return 0
    else:
        print(f"⚠️  {tester.tests_run - tester.tests_passed} tests failed")
        return 1

if __name__ == "__main__":
    sys.exit(main())