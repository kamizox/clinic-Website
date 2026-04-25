import { useEffect, useState } from "react";
import { MapContainer, TileLayer, Marker, useMap, useMapEvents } from "react-leaflet";
import L from "leaflet";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, Loader2, MapPin } from "lucide-react";

// Fix default marker icons
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

export interface AddressValue {
  label: string;
  lat: number;
  lng: number;
}

interface Props {
  value?: AddressValue;
  onChange: (v: AddressValue) => void;
}

const Recenter = ({ lat, lng }: { lat: number; lng: number }) => {
  const map = useMap();
  useEffect(() => {
    map.setView([lat, lng], 15);
  }, [lat, lng, map]);
  return null;
};

const ClickPicker = ({ onPick }: { onPick: (lat: number, lng: number) => void }) => {
  useMapEvents({
    click(e) {
      onPick(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
};

export const AddressPicker = ({ value, onChange }: Props) => {
  const [query, setQuery] = useState(value?.label ?? "");
  const [results, setResults] = useState<Array<{ display_name: string; lat: string; lon: string }>>([]);
  const [loading, setLoading] = useState(false);
  const center = value ?? { lat: 40.7128, lng: -74.006, label: "" };

  const search = async () => {
    if (!query.trim()) return;
    setLoading(true);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=5`
      );
      const data = await res.json();
      setResults(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const reverseGeocode = async (lat: number, lng: number) => {
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`
      );
      const data = await res.json();
      onChange({ label: data.display_name ?? `${lat.toFixed(4)}, ${lng.toFixed(4)}`, lat, lng });
      setQuery(data.display_name ?? "");
    } catch {
      onChange({ label: `${lat.toFixed(4)}, ${lng.toFixed(4)}`, lat, lng });
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), search())}
          placeholder="Search address…"
        />
        <Button type="button" onClick={search} variant="secondary" disabled={loading}>
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
        </Button>
      </div>

      {results.length > 0 && (
        <div className="rounded-xl border bg-card max-h-40 overflow-y-auto divide-y">
          {results.map((r, i) => (
            <button
              key={i}
              type="button"
              onClick={() => {
                onChange({ label: r.display_name, lat: parseFloat(r.lat), lng: parseFloat(r.lon) });
                setQuery(r.display_name);
                setResults([]);
              }}
              className="w-full text-left px-3 py-2 text-sm hover:bg-muted flex items-start gap-2"
            >
              <MapPin className="h-4 w-4 mt-0.5 shrink-0 text-primary" />
              <span className="line-clamp-2">{r.display_name}</span>
            </button>
          ))}
        </div>
      )}

      <div className="h-56 rounded-xl overflow-hidden border">
        <MapContainer
          center={[center.lat, center.lng]}
          zoom={value ? 15 : 3}
          style={{ height: "100%", width: "100%" }}
        >
          <TileLayer
            attribution='&copy; OpenStreetMap'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          {value && <Marker position={[value.lat, value.lng]} />}
          {value && <Recenter lat={value.lat} lng={value.lng} />}
          <ClickPicker onPick={reverseGeocode} />
        </MapContainer>
      </div>
      <p className="text-xs text-muted-foreground">Tip: search above or click anywhere on the map.</p>
    </div>
  );
};
