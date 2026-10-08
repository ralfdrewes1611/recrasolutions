import React, { useState } from 'react';
import { BookOpen, ChevronDown, ExternalLink } from 'lucide-react';

export const InfraBenchmarks = () => {
  const [open, setOpen] = useState(false);
  return <section className="infra-benchmarks" data-testid="infra-benchmarks">
    <button type="button" onClick={() => setOpen(v => !v)} aria-expanded={open} aria-controls="infra-sources-content" data-testid="infra-sources-toggle"><BookOpen size={16} /><span>Onderzochte kengetallen & bronnen</span><ChevronDown size={16} style={{ transform: open ? 'rotate(180deg)' : undefined }} /></button>
    {open && <div id="infra-sources-content" data-testid="infra-sources-content">
      <p className="infra-source-warning" data-testid="infra-source-warning">Algemene referenties, géén bevestigde campingtarieven. Ze worden niet automatisch als begrotingsprijs gebruikt.</p>
      <article data-testid="infra-source-earth"><h3>Grondverzet · € 8–25 / m³</h3><p>Graven, laden en transport volgens Van Dorresteijn. Btw-basis niet vermeld. Afvoercondities, aanvullen, verdichten en bemaling afzonderlijk controleren.</p><a href="https://vandorresteijnbv.nl/kennisbank/wat-zijn-de-kosten-van-grondverzet-per-kubieke-meter/" target="_blank" rel="noreferrer" data-testid="infra-source-earth-link">Van Dorresteijn <ExternalLink size={12} /></a></article>
      <article data-testid="infra-source-sewer"><h3>Riolering · € 150–200 / meter</h3><p>Werkspot: trajecten vanaf 10 meter, inclusief btw en materiaal. Woningbouwreferentie, niet een volledig campingnet. De scope kan grondwerk bevatten: niet optellen bij een aparte sleufprijs zonder correctie.</p><a href="https://www.werkspot.nl/loodgieterswerk/prijzen-kosten/riolering-aanleggen" target="_blank" rel="noreferrer" data-testid="infra-source-sewer-link">Werkspot <ExternalLink size={12} /></a></article>
      <article data-testid="infra-source-utilities"><h3>Water & elektra · offerte nodig</h3><p>Geen voldoende onderbouwd, algemeen campingtarief per meter gevonden. Diameter, kabeldoorsnede, afstand, vermogen en aantal aansluitingen bepalen het budget. Meterprijzen blijven daarom leeg.</p><a href="https://www.seijsener.com/projecten/siblu-meerwijck" target="_blank" rel="noreferrer" data-testid="infra-source-utilities-link">Praktijkvoorbeeld Seijsener <ExternalLink size={12} /></a></article>
    </div>}
  </section>;
};