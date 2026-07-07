import React, { useEffect, useState } from 'react';
import { MapPin, ArrowRight } from 'lucide-react';

export function LocationMap({ address, satellite = false, height = 220, title = 'Locatie', testId = 'location-map' }) {
  const [debounced, setDebounced] = useState(address);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(address), 800);
    return () => clearTimeout(t);
  }, [address]);

  if (!debounced || debounced.trim().length < 3) return null;

  const q = encodeURIComponent(debounced.trim());
  return (
    <div className="bg-white border border-[#e5e2d9] rounded-2xl overflow-hidden" data-testid={testId}>
      <div className="px-4 py-2.5 border-b border-[#f0ede6] flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs font-bold text-[#244628]">
          <MapPin size={13} className="text-[#0f766e]" /> {title}
        </div>
        <a
          href={`https://www.google.com/maps/search/?api=1&query=${q}`}
          target="_blank"
          rel="noreferrer"
          className="text-[10px] text-[#0f766e] hover:underline flex items-center gap-1"
        >
          Open in Google Maps <ArrowRight size={11} />
        </a>
      </div>
      <iframe
        title={`Kaart van ${debounced}`}
        src={`https://www.google.com/maps?q=${q}${satellite ? '&t=k' : ''}&output=embed`}
        width="100%"
        height={height}
        loading="lazy"
        style={{ border: 0, display: 'block' }}
        referrerPolicy="no-referrer-when-downgrade"
      />
    </div>
  );
}
