import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Checkbox } from "@/components/ui/checkbox";
import axios from "axios";
import { API } from "@/App";
import { toast } from "sonner";
import { format } from "date-fns";
import { id } from "date-fns/locale";
import { CalendarIcon, Save } from "lucide-react";
import { cn } from "@/lib/utils";

export default function InputDinas({ admin, pegawaiList, onSuccess }) {
  const [selectedPegawai, setSelectedPegawai] = useState([]);
  const [tanggal, setTanggal] = useState(null);
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(false);

  const handleTogglePegawai = (pegawaiId) => {
    setSelectedPegawai((prev) =>
      prev.includes(pegawaiId)
        ? prev.filter((id) => id !== pegawaiId)
        : [...prev, pegawaiId]
    );
  };

  const handleSelectAll = () => {
    if (selectedPegawai.length === pegawaiList.length) {
      setSelectedPegawai([]);
    } else {
      setSelectedPegawai(pegawaiList.map((p) => p.id));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (selectedPegawai.length === 0) {
      toast.error("Pilih minimal satu pegawai");
      return;
    }
    if (!tanggal) {
      toast.error("Pilih tanggal");
      return;
    }
    if (!status) {
      toast.error("Pilih status dinas");
      return;
    }

    setLoading(true);
    try {
      const formattedDate = format(tanggal, "yyyy-MM-dd");
      await axios.post(`${API}/dinas`, {
        pegawai_ids: selectedPegawai,
        tanggal: formattedDate,
        status: status,
        created_by: admin.nip,
      });

      toast.success("Data dinas berhasil disimpan!");
      setSelectedPegawai([]);
      setTanggal(null);
      setStatus("");
      onSuccess();
    } catch (error) {
      toast.error("Gagal menyimpan data");
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="shadow-lg border-0">
      <CardHeader>
        <CardTitle className="text-2xl">Input Data Dinas</CardTitle>
        <CardDescription>
          Pilih pegawai dan masukkan data kedinasan
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Pegawai Selection */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label className="text-base font-semibold">Pilih Pegawai</Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleSelectAll}
                data-testid="select-all-button"
              >
                {selectedPegawai.length === pegawaiList.length
                  ? "Batal Pilih Semua"
                  : "Pilih Semua"}
              </Button>
            </div>
            <div className="border rounded-lg p-4 max-h-64 overflow-y-auto bg-gray-50">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {pegawaiList.map((pegawai) => (
                  <div
                    key={pegawai.id}
                    className="flex items-center space-x-3 p-3 rounded-md hover:bg-white transition-colors"
                  >
                    <Checkbox
                      id={pegawai.id}
                      checked={selectedPegawai.includes(pegawai.id)}
                      onCheckedChange={() => handleTogglePegawai(pegawai.id)}
                      data-testid={`checkbox-${pegawai.nip}`}
                    />
                    <Label
                      htmlFor={pegawai.id}
                      className="cursor-pointer flex-1"
                    >
                      <div className="font-medium">{pegawai.nama}</div>
                      <div className="text-sm text-gray-500">{pegawai.nip}</div>
                    </Label>
                  </div>
                ))}
              </div>
              {pegawaiList.length === 0 && (
                <p className="text-center text-gray-500 py-4">
                  Belum ada data pegawai. Tambahkan di tab Pegawai.
                </p>
              )}
            </div>
            <p className="text-sm text-gray-600">
              {selectedPegawai.length} pegawai dipilih
            </p>
          </div>

          {/* Date Selection */}
          <div className="space-y-2">
            <Label className="text-base font-semibold">Tanggal</Label>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  data-testid="date-picker-button"
                  className={cn(
                    "w-full justify-start text-left font-normal h-12",
                    !tanggal && "text-muted-foreground"
                  )}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {tanggal ? (
                    format(tanggal, "PPP", { locale: id })
                  ) : (
                    <span>Pilih tanggal</span>
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={tanggal}
                  onSelect={setTanggal}
                  locale={id}
                  initialFocus
                />
              </PopoverContent>
            </Popover>
          </div>

          {/* Status Selection */}
          <div className="space-y-2">
            <Label className="text-base font-semibold">Status Dinas</Label>
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger className="h-12" data-testid="status-select">
                <SelectValue placeholder="Pilih status dinas" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="luar_kota" data-testid="status-luar-kota">
                  <div className="flex items-center">
                    <div className="w-4 h-4 rounded-full bg-blue-500 mr-2"></div>
                    Dinas Luar Kota
                  </div>
                </SelectItem>
                <SelectItem value="dalam_kota" data-testid="status-dalam-kota">
                  <div className="flex items-center">
                    <div className="w-4 h-4 rounded-full bg-pink-500 mr-2"></div>
                    Dinas Dalam Kota
                  </div>
                </SelectItem>
                <SelectItem value="cuti" data-testid="status-cuti">
                  <div className="flex items-center">
                    <div className="w-4 h-4 rounded-full bg-yellow-500 mr-2"></div>
                    Cuti
                  </div>
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          <Button
            type="submit"
            data-testid="submit-dinas-button"
            className="w-full h-12 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700"
            disabled={loading}
          >
            {loading ? (
              "Menyimpan..."
            ) : (
              <>
                <Save className="w-4 h-4 mr-2" />
                Simpan Data Dinas
              </>
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}