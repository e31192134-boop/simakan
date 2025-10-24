import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import axios from "axios";
import { API } from "@/App";
import { toast } from "sonner";
import { UserPlus, Users } from "lucide-react";

export default function ManajemenPegawai({ pegawaiList, onUpdate }) {
  const [open, setOpen] = useState(false);
  const [nip, setNip] = useState("");
  const [nama, setNama] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!nip.trim() || !nama.trim()) {
      toast.error("NIP dan Nama harus diisi");
      return;
    }

    setLoading(true);
    try {
      await axios.post(`${API}/pegawai`, {
        nip: nip.trim(),
        nama: nama.trim(),
      });

      toast.success("Pegawai berhasil ditambahkan!");
      setNip("");
      setNama("");
      setOpen(false);
      onUpdate();
    } catch (error) {
      if (error.response?.data?.detail) {
        toast.error(error.response.data.detail);
      } else {
        toast.error("Gagal menambahkan pegawai");
      }
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="shadow-lg border-0">
      <CardHeader>
        <div className="flex justify-between items-center">
          <div>
            <CardTitle className="text-2xl flex items-center">
              <Users className="w-6 h-6 mr-2 text-blue-600" />
              Manajemen Pegawai
            </CardTitle>
            <CardDescription>Kelola data pegawai</CardDescription>
          </div>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button data-testid="add-pegawai-button" className="bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700">
                <UserPlus className="w-4 h-4 mr-2" />
                Tambah Pegawai
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Tambah Pegawai Baru</DialogTitle>
                <DialogDescription>
                  Masukkan data pegawai yang akan ditambahkan
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="nip">NIP</Label>
                  <Input
                    id="nip"
                    data-testid="pegawai-nip-input"
                    type="text"
                    placeholder="Masukkan NIP"
                    value={nip}
                    onChange={(e) => setNip(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="nama">Nama Lengkap</Label>
                  <Input
                    id="nama"
                    data-testid="pegawai-nama-input"
                    type="text"
                    placeholder="Masukkan nama lengkap"
                    value={nama}
                    onChange={(e) => setNama(e.target.value)}
                  />
                </div>
                <Button
                  type="submit"
                  data-testid="submit-pegawai-button"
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
          {pegawaiList.map((pegawai) => (
            <div
              key={pegawai.id}
              data-testid={`pegawai-item-${pegawai.nip}`}
              className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
            >
              <div>
                <div className="font-semibold text-gray-800">{pegawai.nama}</div>
                <div className="text-sm text-gray-600">NIP: {pegawai.nip}</div>
              </div>
            </div>
          ))}
          {pegawaiList.length === 0 && (
            <p className="text-center text-gray-500 py-8">
              Belum ada data pegawai. Klik tombol "Tambah Pegawai" untuk menambahkan.
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}