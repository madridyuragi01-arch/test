import React, { useMemo, useState } from 'react';
import { Building2, MapPin, RotateCcw, Users, ZoomIn, ZoomOut } from 'lucide-react';
import { UZBEKISTAN_REGIONS, getRegionById } from '../shared/regions';

export interface MapBranchPoint {
  id: string;
  centerId: string;
  centerName: string;
  branchName: string;
  regionId: string;
  address: string;
  studentCount: number;
  roomsCount: number;
  isMain?: boolean;
}

interface UzbekistanMapProps {
  branches: MapBranchPoint[];
  title?: string;
  subtitle?: string;
  highlightCenterId?: string;
  compact?: boolean;
}

export const UzbekistanMap: React.FC<UzbekistanMapProps> = ({
  branches,
  title = "O'zbekiston bo'ylab o'quv markazlari xaritasi",
  subtitle = 'Hududni tanlang va faol filiallar hamda o‘quvchilar sonini real vaqtda ko‘ring',
  highlightCenterId,
  compact = false,
}) => {
  const [selectedRegionId, setSelectedRegionId] = useState<string>('tashkent_city');
  const [hoveredRegionId, setHoveredRegionId] = useState<string | null>(null);
  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [searchQuery, setSearchQuery] = useState('');

  const regionStats = useMemo(() => {
    const map = new Map<string, { branches: MapBranchPoint[]; students: number; centers: Set<string> }>();
    for (const reg of UZBEKISTAN_REGIONS) {
      map.set(reg.id, { branches: [], students: 0, centers: new Set() });
    }
    for (const b of branches) {
      const entry = map.get(b.regionId) ?? map.get('tashkent_city')!;
      entry.branches.push(b);
      entry.students += b.studentCount;
      entry.centers.add(b.centerId);
    }
    return map;
  }, [branches]);

  const activeRegion = getRegionById(selectedRegionId);
  const activeStats = regionStats.get(activeRegion.id) ?? {
    branches: [],
    students: 0,
    centers: new Set<string>(),
  };

  const filteredBranches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = q
      ? branches.filter(
          (b) =>
            b.centerName.toLowerCase().includes(q) ||
            b.branchName.toLowerCase().includes(q) ||
            b.address.toLowerCase().includes(q) ||
            getRegionById(b.regionId).name.toLowerCase().includes(q),
        )
      : activeStats.branches;
    return list;
  }, [activeStats.branches, branches, searchQuery]);

  const totalStudents = useMemo(
    () => branches.reduce((acc, b) => acc + b.studentCount, 0),
    [branches],
  );
  const activeRegionsCount = useMemo(
    () =>
      Array.from(regionStats.values()).filter((entry) => entry.branches.length > 0).length,
    [regionStats],
  );

  const handleRegionSelect = (regionId: string) => {
    setSelectedRegionId(regionId);
    setSearchQuery('');
  };

  const handleZoomIn = () => setZoom((z) => Math.min(1.65, Number((z + 0.2).toFixed(2))));
  const handleZoomOut = () => setZoom((z) => Math.max(0.9, Number((z - 0.2).toFixed(2))));
  const handleResetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
      <div className="p-6 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h3 className="font-display text-xl font-bold text-[#0C0D10]">{title}</h3>
          <p className="text-sm text-slate-600 mt-1">{subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-6 text-sm">
          <div>
            <span className="text-slate-500">Hududlar</span>
            <span className="ml-2 font-mono font-semibold text-[#0C0D10] tabular-nums">
              {activeRegionsCount} / 14
            </span>
          </div>
          <span className="text-slate-300" aria-hidden="true">
            ·
          </span>
          <div>
            <span className="text-slate-500">Filiallar</span>
            <span className="ml-2 font-mono font-semibold text-[#0C0D10] tabular-nums">
              {branches.length}
            </span>
          </div>
          <span className="text-slate-300" aria-hidden="true">
            ·
          </span>
          <div>
            <span className="text-slate-500">O'quvchilar</span>
            <span className="ml-2 font-mono font-semibold text-[#127CE5] tabular-nums">
              {totalStudents.toLocaleString('ru-RU')}
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* Vector Map Canvas */}
        <div className="lg:col-span-7 bg-[#F8FAFC] p-4 sm:p-6 relative border-b lg:border-b-0 lg:border-r border-slate-200 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-3 mb-3">
            <div className="text-xs text-slate-500 flex items-center gap-2">
              <MapPin className="w-3.5 h-3.5 text-[#127CE5]" />
              <span>
                Tanlangan hudud:{' '}
                <strong className="text-[#0C0D10] font-semibold">{activeRegion.name}</strong>
              </span>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleZoomOut}
                aria-label="Xaritani kichraytirish"
                className="w-8 h-8 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleZoomIn}
                aria-label="Xaritani kattalashtirish"
                className="w-8 h-8 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleResetView}
                aria-label="Xarita ko'rinishini tiklash"
                className="w-8 h-8 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div
            className={`w-full overflow-hidden rounded-xl bg-white border border-slate-200/80 ${
              compact ? 'h-[320px]' : 'h-[380px] sm:h-[420px]'
            } flex items-center justify-center relative`}
          >
            <svg
              viewBox="0 0 900 560"
              className="w-full h-full select-none transition-transform duration-200 ease-out"
              style={{
                transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
              }}
              role="img"
              aria-label="O'zbekiston viloyatlari xaritasi"
            >
              <defs>
                <pattern id="uz-map-grid" width="36" height="36" patternUnits="userSpaceOnUse">
                  <path
                    d="M 36 0 L 0 0 0 36"
                    fill="none"
                    stroke="#F1F5F9"
                    strokeWidth="1"
                  />
                </pattern>
              </defs>
              <rect width="900" height="560" fill="url(#uz-map-grid)" />

              {/* Regions */}
              {UZBEKISTAN_REGIONS.map((region) => {
                const stats = regionStats.get(region.id);
                const count = stats?.branches.length ?? 0;
                const isSelected = selectedRegionId === region.id;
                const isHovered = hoveredRegionId === region.id;
                const hasOwnBranch =
                  highlightCenterId &&
                  stats?.branches.some((b) => b.centerId === highlightCenterId);

                let fillColor = '#F1F5F9';
                if (count > 0) fillColor = '#DBEAFE';
                if (count >= 2) fillColor = '#BFDBFE';
                if (hasOwnBranch) fillColor = '#93C5FD';
                if (isHovered && !isSelected) fillColor = '#60A5FA';
                if (isSelected) fillColor = '#127CE5';

                return (
                  <g
                    key={region.id}
                    onClick={() => handleRegionSelect(region.id)}
                    onMouseEnter={() => setHoveredRegionId(region.id)}
                    onMouseLeave={() => setHoveredRegionId(null)}
                    className="cursor-pointer transition-colors duration-150"
                  >
                    <path
                      d={region.path}
                      fill={fillColor}
                      stroke={isSelected ? '#0B4F96' : '#CBD5E1'}
                      strokeWidth={isSelected ? 2.4 : 1.2}
                      strokeLinejoin="round"
                    />
                  </g>
                );
              })}

              {/* Region Pin Markers & Counts */}
              {UZBEKISTAN_REGIONS.map((region) => {
                const stats = regionStats.get(region.id);
                const count = stats?.branches.length ?? 0;
                const isSelected = selectedRegionId === region.id;
                const labelY = region.mapY + (region.labelOffsetY ?? 0);

                return (
                  <g
                    key={`${region.id}-marker`}
                    onClick={() => handleRegionSelect(region.id)}
                    className="cursor-pointer"
                  >
                    {count > 0 ? (
                      <>
                        <circle
                          cx={region.mapX}
                          cy={region.mapY}
                          r={isSelected ? 14 : 11}
                          fill={isSelected ? '#0C0D10' : '#127CE5'}
                          stroke="#FFFFFF"
                          strokeWidth="2.5"
                        />
                        <text
                          x={region.mapX}
                          y={region.mapY + 4}
                          textAnchor="middle"
                          fill="#FFFFFF"
                          fontSize="11"
                          fontWeight="700"
                          fontFamily="JetBrains Mono, monospace"
                        >
                          {count}
                        </text>
                      </>
                    ) : (
                      <circle
                        cx={region.mapX}
                        cy={region.mapY}
                        r={4.5}
                        fill={isSelected ? '#FFFFFF' : '#94A3B8'}
                      />
                    )}
                    <text
                      x={region.mapX + (region.labelOffsetX ?? 0)}
                      y={labelY + (count > 0 ? 25 : 17)}
                      textAnchor="middle"
                      fill={isSelected ? '#0C0D10' : '#475569'}
                      fontSize="10.5"
                      fontWeight={isSelected ? '700' : '500'}
                      fontFamily="Plus Jakarta Sans, sans-serif"
                    >
                      {region.capital}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Quick Region Filter Strip */}
          <div className="mt-3 flex items-center gap-1.5 overflow-x-auto pb-1">
            {UZBEKISTAN_REGIONS.map((reg) => {
              const count = regionStats.get(reg.id)?.branches.length ?? 0;
              const isSelected = reg.id === selectedRegionId;
              return (
                <button
                  key={reg.id}
                  type="button"
                  onClick={() => handleRegionSelect(reg.id)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#0C0D10] text-white'
                      : count > 0
                        ? 'bg-white border border-slate-200 text-[#0C0D10] hover:border-[#127CE5]'
                        : 'bg-white/60 border border-slate-200/70 text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {reg.capital}
                  {count > 0 && (
                    <span className="ml-1.5 font-mono text-[11px] opacity-80">{count}</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Region Details & Branches List */}
        <div className="lg:col-span-5 p-6 flex flex-col justify-between bg-white">
          <div>
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200">
              <div>
                <p className="text-xs font-medium text-[#127CE5]">Hudud tafsiloti</p>
                <h4 className="font-display text-lg font-bold text-[#0C0D10] mt-0.5">
                  {activeRegion.name}
                </h4>
                <p className="text-xs text-slate-500 mt-0.5 font-mono tabular-nums">
                  {activeRegion.lat.toFixed(4)}° N · {activeRegion.lng.toFixed(4)}° E
                </p>
              </div>
              <div className="text-right">
                <p className="font-mono text-xl font-bold text-[#0C0D10] tabular-nums">
                  {activeStats.students.toLocaleString('ru-RU')}
                </p>
                <p className="text-xs text-slate-500">faol o'quvchi</p>
              </div>
            </div>

            <div className="mt-4">
              <label htmlFor="map-branch-search" className="sr-only">
                Markaz yoki manzil bo'yicha qidirish
              </label>
              <input
                id="map-branch-search"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Barcha hududlar bo'yicha markaz qidirish..."
                className="w-full px-3.5 py-2 text-sm bg-[#F8FAFC] border border-slate-200 rounded-xl focus:outline-none focus:border-[#127CE5] text-[#0C0D10]"
              />
            </div>

            <div className="mt-4 space-y-2.5 max-h-[270px] overflow-y-auto pr-1">
              {filteredBranches.length === 0 ? (
                <div className="py-10 text-center border border-dashed border-slate-200 rounded-xl bg-[#F8FAFC]">
                  <Building2 className="w-6 h-6 text-slate-400 mx-auto mb-2" />
                  <p className="text-sm font-medium text-slate-700">
                    {activeRegion.name} hududida hozircha filial yo'q
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    Markazingizni ro'yxatdan o'tkazing va xaritada birinchi bo'ling
                  </p>
                </div>
              ) : (
                filteredBranches.map((branch) => (
                  <div
                    key={branch.id}
                    className={`p-3.5 rounded-xl border transition-colors ${
                      highlightCenterId && branch.centerId === highlightCenterId
                        ? 'border-[#127CE5] bg-[#EFF6FF]/60'
                        : 'border-slate-200 bg-[#F8FAFC]/60 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-semibold text-sm text-[#0C0D10] truncate">
                          {branch.centerName}
                        </p>
                        <p className="text-xs text-slate-600 mt-0.5 truncate">
                          {branch.branchName} · {getRegionById(branch.regionId).capital}
                        </p>
                        <p className="text-xs text-slate-500 mt-1 flex items-center gap-1">
                          <MapPin className="w-3 h-3 shrink-0 text-slate-400" />
                          <span className="truncate">{branch.address}</span>
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="font-mono text-sm font-semibold text-[#0C0D10] tabular-nums inline-flex items-center gap-1">
                          <Users className="w-3.5 h-3.5 text-[#127CE5]" />
                          {branch.studentCount}
                        </p>
                        <p className="text-[11px] text-slate-500 font-mono tabular-nums">
                          {branch.roomsCount} xona
                        </p>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
            <span>Jami markazlar: {new Set(branches.map((b) => b.centerId)).size} ta</span>
            <span>Real vaqt geolokatsiya</span>
          </div>
        </div>
      </div>
    </div>
  );
};
