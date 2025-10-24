import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import axios from "axios";
import { API } from "@/App";
import { toast } from "sonner";
import { format } from "date-fns";
import { id } from "date-fns/locale";
import { CalendarIcon, Plus, Trash2, Calendar as CalendarLucide } from "lucide-react";
import { cn } from "@/lib/utils";

export default function ManajemenHariLibur({ tahun, hariLiburList, onUpdate }) {
  const [open, setOpen] = useState(false);
  const [tanggal, setTanggal] = useState(null);
  const [keterangan, setKeterangan] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!tanggal) {
      toast.error("Pilih tanggal");
      return;
    }
    if (!keterangan.trim()) {
      toast.error("Keterangan harus diisi");
      return;
    }

    setLoading(true);
    try {
      const formattedDate = format(tanggal, "yyyy-MM-dd");
      await axios.post(`${API}/hari-libur`, {
        tanggal: formattedDate,
        keterangan: keterangan.trim(),
      });

      toast.success("Hari libur berhasil ditambahkan!");
      setTanggal(null);
      setKeterangan("");
      setOpen(false);
      onUpdate();
    } catch (error) {
      if (error.response?.data?.detail) {
        toast.error(error.response.data.detail);
      } else {
        toast.error("Gagal menambahkan hari libur");
      }
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Yakin ingin menghapus hari libur ini?")) {
      return;
    }

    try {
      await axios.delete(`${API}/hari-libur/${id}`);
      toast.success("Hari libur berhasil dihapus!");
      onUpdate();
    } catch (error) {
      toast.error("Gagal menghapus hari libur");
      console.error(error);
    }
  };

  const formatTanggal = (dateStr) => {
    const date = new Date(dateStr);
    return format(date, "dd MMMM yyyy", { locale: id });
  };

  return (
    <Card className="shadow-lg border-0">
      <CardHeader>
        <div className="flex justify-between items-center">
          <div>
            <CardTitle className="text-2xl flex items-center">
              <CalendarLucide className="w-6 h-6 mr-2 text-blue-600" />
              Manajemen Hari Libur {tahun}
            </CardTitle>
            <CardDescription>
              Kelola hari libur nasional (Sabtu & Minggu otomatis merah)
            </CardDescription>
          </div>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button data-testid="add-libur-button" className="bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700">
                <Plus className="w-4 h-4 mr-2" />
                Tambah Hari Libur
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Tambah Hari Libur</DialogTitle>
                <DialogDescription>
                  Masukkan tanggal dan keterangan hari libur nasional
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label>Tanggal</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        data-testid="libur-date-picker"
                        className={cn(
                          "w-full justify-start text-left font-normal",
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
                <div className="space-y-2">
                  <Label htmlFor="keterangan">Keterangan</Label>
                  <Input
                    id="keterangan"
                    data-testid="libur-keterangan-input"
                    type="text"
                    placeholder="Contoh: Hari Kemerdekaan RI"
                    value={keterangan}
                    onChange={(e) => setKeterangan(e.target.value)}
                  />
                </div>
                <Button
                  type="submit"
                  data-testid="submit-libur-button"
                  className="w-full bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700"
                  disabled={loading}
                >
                  {loading ? "Menyimpan..." : "Simpan"}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {hariLiburList.map((libur) => (
            <div
              key={libur.id}
              data-testid={`libur-item-${libur.tanggal}`}
              className="flex items-center justify-between p-4 bg-red-50 rounded-lg hover:bg-red-100 transition-colors"
            >
              <div>
                <div className="font-semibold text-gray-800">{libur.keterangan}</div>
                <div className="text-sm text-gray-600">{formatTanggal(libur.tanggal)}</div>
              </div>
              <Button
                variant="ghost"
                size="sm"
                data-testid={`delete-libur-${libur.tanggal}`}
                onClick={() => handleDelete(libur.id)}
                className="text-red-600 hover:text-red-700 hover:bg-red-200"
              >
                <Trash2 className="w-4 h-4" />
              </Button>
            </div>
          ))}
          {hariLiburList.length === 0 && (
            <p className="text-center text-gray-500 py-8">
              Belum ada hari libur nasional untuk tahun {tahun}. Klik tombol "Tambah Hari Libur" untuk menambahkan.
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}