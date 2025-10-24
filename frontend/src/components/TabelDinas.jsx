import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Calendar } from "lucide-react";

export default function TabelDinas({ bulan, tahun, pegawaiList, dinasRecords, hariLiburList }) {
  const getDaysInMonth = (month, year) => {
    return new Date(year, month, 0).getDate();
  };

  const numDays = getDaysInMonth(bulan, tahun);
  const days = Array.from({ length: numDays }, (_, i) => i + 1);

  const hariLiburSet = new Set(hariLiburList.map((hl) => hl.tanggal));

  const isWeekend = (day) => {
    const date = new Date(tahun, bulan - 1, day);
    return date.getDay() === 0 || date.getDay() === 6; // Sunday=0, Saturday=6
  };

  const isLibur = (day) => {
    const dateStr = `${tahun}-${bulan.toString().padStart(2, "0")}-${day.toString().padStart(2, "0")}`;
    return hariLiburSet.has(dateStr);
  };

  const getStatusForDate = (pegawaiId, day) => {
    const dateStr = `${tahun}-${bulan.toString().padStart(2, "0")}-${day.toString().padStart(2, "0")}`;
    const record = dinasRecords.find(
      (r) => r.pegawai_id === pegawaiId && r.tanggal === dateStr
    );
    return record?.status || null;
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "luar_kota":
        return "bg-blue-500 text-white";
      case "dalam_kota":
        return "bg-pink-500 text-white";
      case "cuti":
        return "bg-yellow-400 text-gray-800";
      default:
        return "";
    }
  };

  const getStatusLabel = (status) => {
    switch (status) {
      case "luar_kota":
        return "LK";
      case "dalam_kota":
        return "DK";
      case "cuti":
        return "Cuti";
      default:
        return "";
    }
  };

  const namaBulan = [
    "Januari", "Februari", "Maret", "April", "Mei", "Juni",
    "Juli", "Agustus", "September", "Oktober", "November", "Desember"
  ];

  return (
    <Card className="shadow-lg border-0">
      <CardHeader>
        <CardTitle className="text-2xl flex items-center">
          <Calendar className="w-6 h-6 mr-2 text-blue-600" />
          Tabel Dinas {namaBulan[bulan - 1]} {tahun}
        </CardTitle>
        <CardDescription>
          Tampilan kalender data dinas pegawai
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="mb-4 flex flex-wrap gap-4 text-sm">
          <div className="flex items-center">
            <div className="w-4 h-4 rounded bg-blue-500 mr-2"></div>
            <span>Dinas Luar Kota</span>
          </div>
          <div className="flex items-center">
            <div className="w-4 h-4 rounded bg-pink-500 mr-2"></div>
            <span>Dinas Dalam Kota</span>
          </div>
          <div className="flex items-center">
            <div className="w-4 h-4 rounded bg-yellow-400 mr-2"></div>
            <span>Cuti</span>
          </div>
          <div className="flex items-center">
            <div className="w-4 h-4 rounded bg-red-500 mr-2"></div>
            <span>Hari Libur</span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <div className="inline-block min-w-full align-middle">
            <div className="overflow-hidden border rounded-lg">
              <table className="min-w-full divide-y divide-gray-200" data-testid="tabel-dinas">
                <thead className="bg-gray-800">
                  <tr>
                    <th className="sticky left-0 z-10 bg-gray-800 px-4 py-3 text-left text-xs font-semibold text-white uppercase tracking-wider">
                      Nama Pegawai
                    </th>
                    {days.map((day) => (
                      <th
                        key={day}
                        className="px-2 py-3 text-center text-xs font-semibold text-white uppercase tracking-wider min-w-[40px]"
                      >
                        {day}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {pegawaiList.map((pegawai) => (
                    <tr key={pegawai.id} className="hover:bg-gray-50" data-testid={`row-${pegawai.nip}`}>
                      <td className="sticky left-0 z-10 bg-white px-4 py-3 text-sm font-medium text-gray-900 border-r">
                        <div>{pegawai.nama}</div>
                        <div className="text-xs text-gray-500">{pegawai.nip}</div>
                      </td>
                      {days.map((day) => {
                        const isLiburDay = isLibur(day) || isWeekend(day);
                        const status = getStatusForDate(pegawai.id, day);
                        const bgColor = isLiburDay
                          ? "bg-red-500 text-white"
                          : status
                          ? getStatusColor(status)
                          : "";
                        const label = isLiburDay
                          ? "L"
                          : status
                          ? getStatusLabel(status)
                          : "";

                        return (
                          <td
                            key={day}
                            data-testid={`cell-${pegawai.nip}-${day}`}
                            className={`px-2 py-3 text-center text-xs font-semibold ${bgColor}`}
                          >
                            {label}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                  {pegawaiList.length === 0 && (
                    <tr>
                      <td
                        colSpan={numDays + 1}
                        className="px-4 py-8 text-center text-gray-500"
                      >
                        Belum ada data pegawai
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}