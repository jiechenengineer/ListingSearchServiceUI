import type { ChangeEvent, FormEvent, ReactNode } from 'react';
import type { SearchFilters } from '../types/listing';
import { ArrowRightIcon, BedIcon, LockIcon, PinIcon, RefreshIcon, RowsIcon, SearchIcon } from './Icons';

type SearchFormProps = {
  /** Editable filter values controlled by App. */
  form: SearchFilters;
  /** Whether a search request is in progress. */
  loading: boolean;
  /** Update a named input in the parent-controlled form. */
  onChange: (event: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => void;
  /** Validate and submit the editable form. */
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  /** Restore defaults and clear applied filters. */
  onReset: () => void;
};

/** Render search filters and their submit/reset actions. */
export default function SearchForm({ form, loading, onChange, onSubmit, onReset }: SearchFormProps): ReactNode {
  return (
    <section className="search-panel" aria-labelledby="search-heading">
      <div className="panel-heading">
        <div><span className="section-kicker">REFINE YOUR SEARCH</span><h2 id="search-heading">What are you looking for?</h2></div>
        <button className="text-button" type="button" onClick={onReset}>Clear all filters <RefreshIcon /></button>
      </div>
      <form onSubmit={onSubmit} noValidate>
        <div className="filter-grid">
          <div className="field-group"><label htmlFor="minPrice">Minimum price</label><div className="input-wrap"><span className="input-prefix">$</span><input id="minPrice" name="minPrice" type="number" min="0" step="1000" inputMode="numeric" placeholder="No minimum" value={form.minPrice} onChange={onChange} /></div></div>
          <div className="field-group"><label htmlFor="maxPrice">Maximum price</label><div className="input-wrap"><span className="input-prefix">$</span><input id="maxPrice" name="maxPrice" type="number" min="0" step="1000" inputMode="numeric" placeholder="No maximum" value={form.maxPrice} onChange={onChange} /></div></div>
          <div className="field-group"><label htmlFor="minBedrooms">Minimum bedrooms</label><div className="input-wrap"><BedIcon /><select id="minBedrooms" name="minBedrooms" value={form.minBedrooms} onChange={onChange}><option value="">Any bedrooms</option><option value="1">1+ bedroom</option><option value="2">2+ bedrooms</option><option value="3">3+ bedrooms</option><option value="4">4+ bedrooms</option><option value="5">5+ bedrooms</option></select></div></div>
          <div className="field-group"><label htmlFor="city">City</label><div className="input-wrap"><PinIcon /><input id="city" name="city" type="text" maxLength={100} placeholder="e.g. Federal Way" value={form.city} onChange={onChange} /></div></div>
          <div className="field-group field-wide"><label htmlFor="keyword">Description keyword</label><div className="input-wrap"><SearchIcon /><input id="keyword" name="keyword" type="search" maxLength={200} placeholder="Try: remodeled kitchen, garden, waterfront..." value={form.keyword} onChange={onChange} /></div><span className="field-hint">Matches listing descriptions</span></div>
          <div className="field-group"><label htmlFor="targetBudget">Target budget <span className="optional-label">OPTIONAL</span></label><div className="input-wrap"><span className="input-prefix">$</span><input id="targetBudget" name="targetBudget" type="number" min="1" step="1000" inputMode="numeric" placeholder="e.g. 650,000" value={form.targetBudget} onChange={onChange} /></div><span className="field-hint">Used to rank budget fit</span></div>
          <div className="field-group"><label htmlFor="pageSize">Results per page</label><div className="input-wrap"><RowsIcon /><select id="pageSize" name="pageSize" value={form.pageSize} onChange={onChange}><option value="5">5 results</option><option value="6">6 results</option><option value="10">10 results</option><option value="20">20 results</option><option value="50">50 results</option><option value="100">100 results</option></select></div></div>
        </div>
        <div className="form-footer">
          <p className="form-note"><LockIcon /> Your search criteria are sent to the MLS listing search API.</p>
          <button className="primary-button" type="submit" disabled={loading}><SearchIcon /> Search listings <ArrowRightIcon /></button>
        </div>
      </form>
    </section>
  );
}
