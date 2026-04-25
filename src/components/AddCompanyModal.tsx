import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { AddressPicker, AddressValue } from "./AddressPicker";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onCreated?: () => void;
}

export const AddCompanyModal = ({ open, onOpenChange, onCreated }: Props) => {
  const { user } = useAuth();
  const [name, setName] = useState("");
  const [since, setSince] = useState("");
  const [openingTime, setOpeningTime] = useState("09:00");
  const [closingTime, setClosingTime] = useState("18:00");
  const [address, setAddress] = useState<AddressValue | undefined>();
  const [busy, setBusy] = useState(false);

  const reset = () => {
    setName(""); setSince(""); setOpeningTime("09:00"); setClosingTime("18:00"); setAddress(undefined);
  };

  const submit = async () => {
    if (!user) return;
    if (!name.trim() || !address) return toast.error("Name and address are required");
    setBusy(true);
    const { error } = await supabase.from("companies").insert({
      owner_id: user.uid,
      name: name.trim(),
      since: since.trim() || null,
      open_time: openingTime,
      close_time: closingTime,
      address_label: address.label,
      address_lat: address.lat,
      address_lng: address.lng,
    });
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success("Company added!");
    reset();
    onOpenChange(false);
    onCreated?.();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">Add your company</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label>Company name *</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Acme Clinic" />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1.5 col-span-1">
              <Label>Since</Label>
              <Input value={since} onChange={(e) => setSince(e.target.value)} placeholder="2015" />
            </div>
            <div className="space-y-1.5">
              <Label>Opens</Label>
              <Input type="time" value={openingTime} onChange={(e) => setOpeningTime(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Closes</Label>
              <Input type="time" value={closingTime} onChange={(e) => setClosingTime(e.target.value)} />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Address *</Label>
            <AddressPicker value={address} onChange={setAddress} />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button onClick={submit} disabled={busy} className="bg-gradient-primary text-primary-foreground shadow-glow hover:opacity-95">
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save company"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
