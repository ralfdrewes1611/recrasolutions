import React from 'react';
import { ChevronRight, Minus, Plus, Search } from 'lucide-react';
import { Input } from '../ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { AttractionArt } from './AttractionArt';
import { euros, FEC_LABELS } from './fecPlan';

export const FecCatalog = ({ products, selected, category, setCategory, search, setSearch, onDetail, onAdd, onRemove, loading, error, onRetry }) => {
  const filtered = products.filter(p => (category === 'all' || p.category === category) && `${p.name} ${p.supplier}`.toLowerCase().includes(search.toLowerCase()));
  return <div className="fec-catalog" data-testid="fec-step-3-content">
    <div className="fec-section-heading"><div><span className="fec-eyebrow">DE COLLECTIE</span><h2>Maak ruimte voor plezier.</h2></div></div>
    <div className="fec-search"><Search size={16} /><Input aria-label="Zoek attractie of leverancier" placeholder="Zoek attractie of leverancier" value={search} onChange={e => setSearch(e.target.value)} data-testid="fec-product-search" /></div>
    <Select value={category} onValueChange={setCategory}>
      <SelectTrigger data-testid="fec-category-select"><SelectValue /></SelectTrigger>
      <SelectContent><SelectItem value="all" data-testid="fec-category-all">Alle attracties</SelectItem>{Object.entries(FEC_LABELS).filter(([key]) => key !== 'routing').map(([key, label]) => <SelectItem key={key} value={key} data-testid={`fec-category-${key}`}>{label}</SelectItem>)}</SelectContent>
    </Select>
    <span className="fec-catalog-count" data-testid="fec-catalog-count">{filtered.length} attracties{selected.length > 0 ? ` · ${selected.length} soorten in je concept` : ''}</span>
    {loading && <p data-testid="fec-catalog-loading" role="status">Collectie laden…</p>}
    {error && <div role="alert" data-testid="fec-catalog-error">De collectie kon niet worden geladen.<button className="fec-text-button" onClick={onRetry} data-testid="fec-catalog-retry">Opnieuw proberen</button></div>}
    {!loading && !error && filtered.length === 0 && <p className="fec-muted" data-testid="fec-search-empty">Geen attracties gevonden.</p>}
    {filtered.map(product => {
      const quantity = selected.find(s => s.product_id === product.id)?.quantity || 0;
      return <article key={product.id} className={`fec-product-card ${quantity ? 'is-added' : ''}`} data-testid={`fec-product-${product.id}`}>
        <button className="fec-product-open" onClick={() => onDetail(product)} data-testid={`fec-product-detail-${product.id}`}>
          <div className="fec-product-drawing"><AttractionArt product={product} testId={`fec-catalog-art-${product.id}`} /></div>
          <div><small data-testid={`fec-product-supplier-${product.id}`}>{product.supplier}</small><h3 data-testid={`fec-product-name-${product.id}`}>{product.name}</h3><span data-testid={`fec-product-footprint-${product.id}`}>{product.footprint_m2} m² <span className="fec-product-separator">/</span> {FEC_LABELS[product.category]}</span></div><ChevronRight size={14} />
        </button>
        <div className="fec-product-bottom"><span data-testid={`fec-product-price-${product.id}`}>{product.pricing_status==='on_request'?'Op aanvraag':euros(product.price_purchase)}<small>{product.pricing_status==='on_request'?'concept · maten indicatief':'excl. installatie'}</small></span>
          {quantity ? <div className="fec-quantity"><button title="Verwijder één" onClick={() => onRemove(product.id)} data-testid={`fec-product-remove-${product.id}`}><Minus size={14} /></button><b data-testid={`fec-product-qty-${product.id}`}>{quantity}</b><button title="Plaats nog één" onClick={() => onAdd(product.id)} data-testid={`fec-product-place-more-${product.id}`}><Plus size={14} /></button></div>
            : <button className="fec-add-button" onClick={() => onAdd(product.id)} data-testid={`fec-product-place-${product.id}`}><Plus size={14} /> Plaatsen</button>}
        </div>
      </article>;
    })}
  </div>;
};