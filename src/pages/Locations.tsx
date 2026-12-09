import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import clsx from 'clsx';
import type * as Leaflet from 'leaflet';
import { Crosshair, ExternalLink, ImagePlus, MapPin, PenTool, Plus, Trash2 } from 'lucide-react';
import { useT } from '@/i18n';
import { useProjects } from '@/store/projects';
import { toast } from '@/store/toast';
import type { LocationSpot, Project } from '@/store/types';
import { parseScreenplay } from '@/domain/screenplay';
import { sunTimes, minutesToClock } from '@/domain/calculators';
import { toPersianDigits } from '@/domain/numbers';
import { uid } from '@/domain/id';
import { mediaDel, mediaSet } from '@/lib/idb';
import { useMediaURL } from '@/lib/useMedia';
import { Badge, Button, Card, Empty, PageHeader } from '@/components/ui';
import { NumberField, Segmented, TextArea, TextField } from '@/components/form';
import { RequireProject } from '@/components/RequireProject';

const TILES = {
  map: { url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png', attr: '© OpenStreetMap contributors', maxNative: 19 },
  satellite: { url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', attr: '© Esri, Maxar, Earthstar Geographics', maxNative: 19 },
  /** Fallback where Esri is unavailable (it is geo-blocked in some countries, e.g. Iran). CC BY 4.0. */
  satelliteFallback: { url: 'https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/{z}/{y}/{x}.jpg', attr: 'Sentinel-2 cloudless – s2maps.eu by EOX IT Services GmbH (Contains modified Copernicus Sentinel data 2016)', maxNative: 14 },
};
const PERMIT_COLOR = { none: '#ef6461', pending: '#f5b942', approved: '#4fd1a5' } as const;

/** Leaflet map, loaded lazily so it never weighs on other pages. */
function MapView({ locations, selected, placing, layer, onPick, onSelect, center }: { locations: LocationSpot[]; selected?: string; placing: boolean; layer: 'map' | 'satellite'; onPick: (lat: number, lng: number) => void; onSelect: (id: string) => void; center: [number, number] }) {
  const { t } = useT();
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<Leaflet.Map | null>(null);
  const L = useRef<typeof Leaflet | null>(null);
  const tiles = useRef<Leaflet.TileLayer | null>(null);
  const markers = useRef<Leaflet.LayerGroup | null>(null);
  const pickRef = useRef(onPick);
  const placingRef = useRef(placing);
  const [err, setErr] = useState(false);
  const [ready, setReady] = useState(false);
  pickRef.current = onPick;
  placingRef.current = placing;

  useEffect(() => {
    let alive = true;
    Promise.all([import('leaflet'), import('leaflet/dist/leaflet.css')])
      .then(([mod]) => {
        if (!alive || !el.current) return;
        const Lf = (mod as unknown as { default?: typeof Leaflet }).default ?? (mod as unknown as typeof Leaflet);
        L.current = Lf;
        map.current = Lf.map(el.current, { zoomControl: true }).setView(center, locations.length ? 12 : 11);
        markers.current = Lf.layerGroup().addTo(map.current);
        map.current.on('click', (e: Leaflet.LeafletMouseEvent) => placingRef.current && pickRef.current(e.latlng.lat, e.latlng.lng));
        setTimeout(() => map.current?.invalidateSize(), 100);
        setErr(false);
        setReady(true);
      })
      .catch(() => setErr(true));
    return () => {
      alive = false;
      map.current?.remove();
      map.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Swap the base layer only when the user switches map/satellite (not on every render).
  useEffect(() => {
    const Lf = L.current;
    const m = map.current;
    if (!ready || !Lf || !m) return;
    const add = (key: keyof typeof TILES) => {
      tiles.current?.remove();
      const def = TILES[key];
      tiles.current = Lf.tileLayer(def.url, { attribution: def.attr, maxZoom: 19, maxNativeZoom: def.maxNative }).addTo(m);
      return tiles.current;
    };
    const layerRef = add(layer);
    if (layer === 'satellite') {
      let errors = 0;
      layerRef.on('tileerror', () => {
        if (++errors === 2 && tiles.current === layerRef) add('satelliteFallback');
      });
    }
  }, [layer, ready]);

  useEffect(() => {
    const Lf = L.current;
    if (!ready || !Lf || !markers.current) return;
    markers.current.clearLayers();
    locations.forEach((l) => {
      Lf.circleMarker([l.lat, l.lng], { radius: selected === l.id ? 11 : 8, color: '#000', weight: 2, fillColor: PERMIT_COLOR[l.permit], fillOpacity: 0.95 })
        .bindTooltip(l.name, { permanent: selected === l.id, direction: 'top' })
        .on('click', () => onSelect(l.id))
        .addTo(markers.current!);
    });
  }, [locations, selected, ready, onSelect]);

  useEffect(() => {
    const l = locations.find((x) => x.id === selected);
    if (l && map.current) map.current.flyTo([l.lat, l.lng], Math.max(map.current.getZoom(), 14), { duration: 0.6 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected]);

  return (
    <div className="relative rounded-2xl overflow-hidden border border-line h-[420px] lg:h-[560px] bg-[#0f1118]">
      {/* Leaflet adds its own classes to this element, so React must never re-render its className. */}
      <div className={clsx('absolute inset-0 z-0', placing && '[&_.leaflet-container]:!cursor-crosshair')} data-testid="map">
        <div ref={el} className="absolute inset-0" />
      </div>
      {err && <div className="absolute inset-0 grid place-items-center text-sm text-muted p-6 text-center">{t('loc.mapError')}</div>}
      {placing && <div className="absolute top-3 inset-x-0 z-[500] flex justify-center pointer-events-none"><span className="rounded-full bg-gold text-ink px-4 py-1.5 text-sm font-semibold shadow-lg">{t('loc.clickMap')}</span></div>}
    </div>
  );
}

function Photo({ k, onRemove, onSketch }: { k: string; onRemove: () => void; onSketch: () => void }) {
  const { t } = useT();
  const url = useMediaURL(k);
  return (
    <div className="relative group rounded-xl overflow-hidden aspect-video bg-white/[0.04]">
      {url && <img src={url} alt="" className="w-full h-full object-cover" />}
      <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition flex items-center justify-center gap-2">
        <Button size="sm" variant="primary" onClick={onSketch}><PenTool size={13} /> {t('loc.storyboard')}</Button>
        <Button size="sm" variant="danger" aria-label={t('common.delete')} onClick={onRemove}><Trash2 size={13} /></Button>
      </div>
    </div>
  );
}

function Detail({ project, loc }: { project: Project; loc: LocationSpot }) {
  const { t, lang } = useT();
  const fa = lang === 'fa';
  const nav = useNavigate();
  const { updateItem, removeItem, addItem } = useProjects();
  const up = (p: Partial<LocationSpot>) => updateItem('locations', loc.id, p);
  const scriptLocs = useMemo(() => parseScreenplay(project.script).locations.map((l) => l.name), [project.script]);
  const tz = project.regionId === 'iran' ? 3.5 : Math.round(loc.lng / 15);
  const sun = sunTimes(project.schedule[0]?.date ?? project.startDate, loc.lat, loc.lng, tz);
  const clock = (m: number) => (fa ? toPersianDigits(minutesToClock(m)) : minutesToClock(m));
  const addPhotos = async (files: FileList) => {
    const keys: string[] = [];
    for (const f of [...files]) {
      const k = `loc-${uid()}`;
      await mediaSet(k, f);
      keys.push(k);
    }
    up({ photoKeys: [...loc.photoKeys, ...keys] });
  };
  const sketchOn = () => {
    addItem('storyboard', { id: uid('f'), scene: project.storyboard.at(-1)?.scene ?? 1, size: 'WS', movement: 'Static', action: loc.name, dialogue: '', duration: 3, locationId: loc.id });
    toast(t('dc.frameMade'));
    nav('/storyboard');
  };

  return (
    <Card className="p-5 space-y-4">
      <div className="flex items-start gap-2">
        <TextField className="flex-1" label={t('f.name')} value={loc.name} onChange={(v) => up({ name: v })} />
        <Button className="mt-6" variant="danger" aria-label={t('common.delete')} onClick={() => { loc.photoKeys.forEach(mediaDel); removeItem('locations', loc.id); }}><Trash2 size={15} /></Button>
      </div>
      <TextField label={t('loc.address')} value={loc.address} onChange={(v) => up({ address: v })} />
      <div className="grid grid-cols-2 gap-3">
        <NumberField label={t('loc.lat')} group={false} value={Math.round(loc.lat * 1e5) / 1e5} min={-90} max={90} onChange={(v) => v !== undefined && up({ lat: v })} />
        <NumberField label={t('loc.lng')} group={false} value={Math.round(loc.lng * 1e5) / 1e5} min={-180} max={180} onChange={(v) => v !== undefined && up({ lng: v })} />
      </div>
      <div>
        <div className="text-xs font-medium text-muted mb-1.5">{t('loc.permit')}</div>
        <Segmented size="sm" ariaLabel={t('loc.permit')} value={loc.permit} onChange={(v) => up({ permit: v })} options={(['none', 'pending', 'approved'] as const).map((p) => ({ value: p, label: t(`loc.permit.${p}`) }))} />
      </div>
      <TextField label={t('f.contact')} value={loc.contact} onChange={(v) => up({ contact: v })} />
      <TextArea label={t('f.notes')} rows={2} value={loc.notes} onChange={(v) => up({ notes: v })} />
      {sun && (
        <div className="rounded-xl bg-gradient-to-r from-gold/10 to-rose/10 border border-gold/20 p-3 text-sm flex flex-wrap gap-x-5 gap-y-1">
          <span className="text-muted">{t('loc.sun')}:</span>
          <span>🌅 {clock(sun.sunrise)}</span>
          <span>🌇 {clock(sun.sunset)}</span>
          <span>✨ {t('calc.golden')} {clock(sun.goldenEveningStart)}</span>
        </div>
      )}
      {scriptLocs.length > 0 && (
        <div>
          <div className="text-xs font-medium text-muted mb-1.5">{t('loc.scenes')}</div>
          <div className="flex flex-wrap gap-1.5">
            {scriptLocs.map((n) => {
              const on = loc.scriptNames.includes(n);
              return (
                <button key={n} aria-pressed={on} onClick={() => up({ scriptNames: on ? loc.scriptNames.filter((x) => x !== n) : [...loc.scriptNames, n] })} className={clsx('rounded-full px-3 py-1 text-xs border', on ? 'border-gold bg-gold/15 text-gold' : 'border-line text-muted')} dir="auto">{n}</button>
              );
            })}
          </div>
        </div>
      )}
      <div>
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-medium text-muted">{t('loc.photos')}</span>
          <label className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs bg-white/[0.06] hover:bg-white/10 cursor-pointer">
            <ImagePlus size={13} /> {t('loc.addPhoto')}
            <input type="file" accept="image/*" multiple className="hidden" aria-label={t('loc.addPhoto')} onChange={(e) => e.target.files && addPhotos(e.target.files)} />
          </label>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {loc.photoKeys.map((k) => <Photo key={k} k={k} onSketch={sketchOn} onRemove={() => { mediaDel(k); up({ photoKeys: loc.photoKeys.filter((x) => x !== k) }); }} />)}
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <a href={`https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${loc.lat},${loc.lng}`} target="_blank" rel="noreferrer noopener"><Button size="sm"><ExternalLink size={13} /> {t('loc.street')}</Button></a>
        <a href={`https://neshan.org/maps/@${loc.lat},${loc.lng},16z,0p`} target="_blank" rel="noreferrer noopener"><Button size="sm"><ExternalLink size={13} /> {t('loc.neshan')}</Button></a>
        <a href={`https://www.openstreetmap.org/?mlat=${loc.lat}&mlon=${loc.lng}#map=17/${loc.lat}/${loc.lng}`} target="_blank" rel="noreferrer noopener"><Button size="sm"><ExternalLink size={13} /> OSM</Button></a>
      </div>
    </Card>
  );
}

function LocationsView({ project }: { project: Project }) {
  const { t, num } = useT();
  const { addItem, updateItem } = useProjects();
  const [sel, setSel] = useState<string | undefined>(project.locations[0]?.id);
  const [placing, setPlacing] = useState(false);
  const [layer, setLayer] = useState<'map' | 'satellite'>('map');
  const selected = project.locations.find((l) => l.id === sel);
  const center: [number, number] = selected ? [selected.lat, selected.lng] : project.regionId === 'iran' ? [35.6997, 51.338] : [48.8566, 2.3522];

  return (
    <div className="space-y-4">
      <PageHeader
        title={t('loc.title')}
        sub={t('loc.sub')}
        actions={
          <>
            <Segmented size="sm" ariaLabel="map layer" value={layer} onChange={setLayer} options={[{ value: 'map', label: t('loc.map') }, { value: 'satellite', label: t('loc.satellite') }]} />
            <Button variant="primary" onClick={() => { const id = uid('loc'); addItem('locations', { id, name: `${t('loc.unnamed')} ${num(project.locations.length + 1)}`, lat: center[0], lng: center[1], address: '', notes: '', permit: 'none', contact: '', photoKeys: [], scriptNames: [] }); setSel(id); setPlacing(true); }}>
              <Plus size={16} /> {t('loc.add')}
            </Button>
            {selected && <Button aria-pressed={placing} onClick={() => setPlacing(!placing)}><Crosshair size={16} /></Button>}
          </>
        }
      />
      <div className="grid lg:grid-cols-[1fr_380px] gap-4">
        <div className="space-y-3 min-w-0">
          <MapView locations={project.locations} selected={sel} placing={placing && !!selected} layer={layer} center={center} onSelect={setSel} onPick={(lat, lng) => { if (sel) updateItem('locations', sel, { lat, lng }); setPlacing(false); }} />
          <div className="flex gap-2 overflow-x-auto pb-1">
            {project.locations.map((l) => (
              <button key={l.id} onClick={() => setSel(l.id)} className={clsx('shrink-0 flex items-center gap-2 rounded-xl border px-3 py-2 text-sm', sel === l.id ? 'border-gold bg-gold/10' : 'border-line hover:bg-white/[0.04]')}>
                <MapPin size={14} style={{ color: PERMIT_COLOR[l.permit] }} /> <span dir="auto">{l.name}</span>
                {l.photoKeys.length > 0 && <Badge>{num(l.photoKeys.length)}</Badge>}
              </button>
            ))}
          </div>
        </div>
        {selected ? <Detail key={selected.id} project={project} loc={selected} /> : <Card><Empty icon={<MapPin />} title={t('loc.empty')} /></Card>}
      </div>
    </div>
  );
}

export function LocationsPage() {
  const { t } = useT();
  return <RequireProject title={t('loc.title')}>{(p) => <LocationsView project={p} />}</RequireProject>;
}
