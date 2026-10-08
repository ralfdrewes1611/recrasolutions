import React, { useState } from 'react';
import { Calculator, ArrowUpRight } from 'lucide-react';
import { InfraBudgetDialog } from './InfraBudgetDialog';

export const InfraBudgetLauncher = ({ project, setProject }) => {
  const [open, setOpen] = useState(false);
  return <><button type="button" className="infra-budget-launcher" onClick={() => setOpen(true)} data-testid="infra-budget-open"><Calculator size={20} /><span><strong>Infra-werkraming</strong><small>Grondwerk, water, elektra & riolering</small></span><ArrowUpRight size={17} /></button>{open && <InfraBudgetDialog project={project} setProject={setProject} onClose={() => setOpen(false)} />}</>;
};