import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import React, { useState } from 'react';
import { DEFAULT_CMS_DATA, normalizeCmsPayload } from '../context/CmsContext.jsx';
import CmsMasterEditor from '../admin/CmsMasterEditor.jsx';

describe('CMS site labels & theme colors', () => {
  it('merges CMS labels over defaults and ignores empty values', () => {
    const out = normalizeCmsPayload({ labels: { footerTitle: 'Chalo shuru karein', headerCta: '' } });
    expect(out.labels.footerTitle).toBe('Chalo shuru karein');
    expect(out.labels.headerCta).toBe(DEFAULT_CMS_DATA.labels.headerCta);
    expect(out.labels.servicesTitle).toBe('Our services');
  });

  it('uses the brand palette as default theme', () => {
    const out = normalizeCmsPayload({});
    expect(out.theme).toEqual({ black: '#000000', dark: '#1F150C', bronze: '#412D15', cream: '#E1DCC9' });
  });

  it('lets the admin edit a label in the Site Text & Labels editor', () => {
    let latest;
    function Harness() {
      const [data, setData] = useState(normalizeCmsPayload({}));
      latest = data;
      return <CmsMasterEditor cmsData={data} setCmsData={setData} onPublish={() => {}} publishing={false} activeSection="labels" onSectionChange={() => {}} />;
    }
    render(<Harness />);
    const input = screen.getByPlaceholderText('Want to start?');
    fireEvent.change(input, { target: { value: 'Kaam shuru karein?' } });
    expect(latest.labels.footerTitle).toBe('Kaam shuru karein?');
  });

  it('renders the Theme Colors editor with four colors', () => {
    render(<CmsMasterEditor cmsData={normalizeCmsPayload({})} setCmsData={() => {}} onPublish={() => {}} publishing={false} activeSection="theme" onSectionChange={() => {}} />);
    expect(screen.getByText('Theme Colors', { selector: 'h2' })).toBeInTheDocument();
    expect(screen.getByDisplayValue('#412D15')).toBeInTheDocument();
  });
});
