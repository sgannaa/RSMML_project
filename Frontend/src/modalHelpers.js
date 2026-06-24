export function openModal(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.classList.add('modal-overlay', 'open');
}

export function closeModal(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.classList.remove('open');
}

// Helper to find an input/select/textarea next to a specific label text
function getFormElementByLabel(container, labelText, selector = 'input, select, textarea') {
  if (!container) return null;
  const labels = container.getElementsByTagName('label');
  for (let i = 0; i < labels.length; i++) {
    if (labels[i].textContent.trim().toLowerCase().includes(labelText.toLowerCase())) {
      const parentF = labels[i].parentElement;
      const element = parentF?.querySelector(selector);
      if (element) return element;
    }
  }
  return null;
}

export function readContractForm() {
  const modal = document.getElementById('modal-contract');
  if (!modal) return null;
  const editing = window.__cmsEditingContract;

  const getVal = (labelText, selector = 'input, select, textarea') => {
    const el = getFormElementByLabel(modal, labelText, selector);
    return el ? el.value : '';
  };

  // Read month-row schedule entries (Month 1: … Month N:)
  const getMonthSchedule = () => {
    const spans = Array.from(modal.getElementsByTagName('span'));
    const entries = [];
    spans.forEach(s => {
      if (/^Month \d+:$/.test(s.textContent.trim())) {
        const input = s.parentElement?.querySelector('input');
        if (input) entries.push(input.value || '');
      }
    });
    return entries;
  };

  const department    = getVal('SBU') || editing?.department || 'Corporate Office';
  // Fall back to stored value so a disabled/empty input doesn't wipe the contract_number
  const contract_number = (getVal('Contract ID')?.trim()) || editing?.contract_number || '';
  const contract_date = getVal('Contract Date') || editing?.contract_date || null;
  const contract_type = getVal('Type of Contract') || editing?.contract_type || '';
  const nature        = getVal('Nature of Contract') || editing?.nature_of_work || '';
  const contract_description = getVal('Contract Description') || editing?.contract_description || '';
  const contract_value_inr = Number(getVal('Value of Contract')) || Number(getVal('Awarded Value')) || editing?.contract_value_inr || 0;
  const emd_amount_inr     = Number(getVal('EMD Amount'))        || editing?.emd_amount_inr     || 0;

  // Period of Contract: prefer the visible display input, fall back to stored value
  const periodDisplay = modal.querySelector('#contract-period-display');
  const period_of_contract = (periodDisplay?.value?.trim()) || getVal('Period of Contract') || editing?.period_of_contract || '';

  const quantity_off_work = Number(getVal('Quantity Off Work')) || editing?.quantity_off_work || 0;
  const end_date          = getVal('Closed Date') || editing?.end_date || null;

  // Schedule: read new month-row inputs
  const scheduleEntries = getMonthSchedule();
  // Persist as slab1–slab5 for backward-compat + full JSON field
  const slab1 = scheduleEntries[0] || '';
  const slab2 = scheduleEntries[1] || '';
  const slab3 = scheduleEntries[2] || '';
  const slab4 = scheduleEntries[3] || '';
  const slab5 = scheduleEntries[4] || '';
  const tentative_schedule = scheduleEntries; // full array

  // Successful Tenderer
  const vendor_name = getVal('Tenderer Name') || editing?.vendor_name || 'TBD Vendor';
  const dloa_no     = getVal('DLOA No')   || editing?.dloa_no   || '';
  const dloa_date   = getVal('DLOA Date') || editing?.dloa_date || null;
  const award_date  = getVal('Award Date')|| editing?.award_date|| null;
  const remarks     = getVal('Remarks')   || '';

  // EIC Info
  const engineer_in_charge = getVal('EIC Name') || editing?.engineer_in_charge || '';

  // Document URLs and names
  const contractDocInput        = modal.querySelector('#contract-doc-url-input');
  const contractDocNameInput    = modal.querySelector('#contract-doc-name-input');
  const corrigendumDocInput     = modal.querySelector('#corrigendum-doc-url-input');
  const corrigendumDocNameInput = modal.querySelector('#corrigendum-doc-name-input');
  const dloaDocInput            = modal.querySelector('#dloa-doc-url-input');
  const dloaDocNameInput        = modal.querySelector('#dloa-doc-name-input');
  const otherDocInput           = modal.querySelector('#other-doc-url-input');
  const otherDocNameInput       = modal.querySelector('#other-doc-name-input');

  const contract_document_url      = contractDocInput        ? contractDocInput.value        : (editing?.contract_document_url || '');
  const contract_document_name     = contractDocNameInput    ? contractDocNameInput.value    : (editing?.contract_document_name || '');
  const corrigendum_document_url   = corrigendumDocInput     ? corrigendumDocInput.value     : (editing?.corrigendum_document_url || '');
  const corrigendum_document_name  = corrigendumDocNameInput ? corrigendumDocNameInput.value : (editing?.corrigendum_document_name || '');
  const dloa_document_url          = dloaDocInput            ? dloaDocInput.value            : (editing?.dloa_document_url || '');
  const dloa_document_name         = dloaDocNameInput        ? dloaDocNameInput.value        : (editing?.dloa_document_name || '');
  const other_document_url         = otherDocInput           ? otherDocInput.value           : (editing?.other_document_url || '');
  const other_document_name        = otherDocNameInput       ? otherDocNameInput.value       : (editing?.other_document_name || '');

  // Build contract_title — preserve existing if nature didn't change
  const contract_title = nature
    ? `${nature} Contract`
    : (editing?.contract_title || contract_description || contract_number);

  return {
    department,
    contract_number,
    contract_date,
    contract_type,
    nature_of_work: nature,
    contract_title,
    contract_description,
    contract_value_inr,
    emd_amount_inr,
    period_of_contract,
    quantity_off_work,
    end_date,
    slab1, slab2, slab3, slab4, slab5,
    tentative_schedule,
    vendor_name,
    dloa_no,
    dloa_date,
    award_date,
    engineer_in_charge,
    remarks,
    contract_document_url,
    contract_document_name,
    corrigendum_document_url,
    corrigendum_document_name,
    dloa_document_url,
    dloa_document_name,
    other_document_url,
    other_document_name,
    contract_status: editing?.contract_status || 'Pending'
  };
}

export function fillContractForm(contract) {
  const modal = document.getElementById('modal-contract');
  if (!modal || !contract) return;

  const setVal = (labelText, val, selector = 'input, select, textarea') => {
    const el = getFormElementByLabel(modal, labelText, selector);
    if (el) {
      el.value = val !== undefined && val !== null ? val : '';
      return true;
    }
    return false;
  };

  const setSlabVal = (index, val) => {
    const span = Array.from(modal.getElementsByTagName('span')).find(s => s.textContent.includes(`Slab ${index}:`));
    const input = span?.parentElement?.querySelector('input');
    if (input) {
      input.value = val !== undefined && val !== null ? val : '';
    }
  };

  // Tab 1 Info
  setVal('SBU', contract.department);
  setVal('Contract ID', contract.contract_number);
  if (contract.contract_date) {
    setVal('Contract Date', new Date(contract.contract_date).toISOString().slice(0, 10));
  } else {
    setVal('Contract Date', '');
  }
  setVal('Type of Contract', contract.contract_type);

  let natureVal = '';
  if (contract.contract_title && contract.contract_title.endsWith(' Contract')) {
    natureVal = contract.contract_title.replace(' Contract', '');
  } else if (contract.nature_of_work) {
    natureVal = contract.nature_of_work;
  }
  setVal('Nature of Contract', natureVal);
  setVal('Contract Description', contract.contract_description);
  setVal('Value of Contract', contract.contract_value_inr);
  setVal('EMD Amount', contract.emd_amount_inr);
  setVal('Period of Contract', contract.period_of_contract || '');
  const displayPeriod = modal.querySelector('#contract-period-display');
  if (displayPeriod) {
    displayPeriod.value = contract.period_of_contract || '';
  }
  setVal('Quantity Off Work', contract.quantity_off_work || '');

  if (contract.end_date) {
    setVal('Closed Date', new Date(contract.end_date).toISOString().slice(0, 10));
  } else {
    setVal('Closed Date', '');
  }

  setSlabVal(1, contract.slab1 || '');
  setSlabVal(2, contract.slab2 || '');
  setSlabVal(3, contract.slab3 || '');
  setSlabVal(4, contract.slab4 || '');
  setSlabVal(5, contract.slab5 || '');

  // Tab 4 successful tenderer
  setVal('Tenderer Name', contract.vendor_name);
  setVal('Contact Person', contract.contact_person || '');
  setVal('DLOA No', contract.dloa_no || '');
  if (contract.dloa_date) {
    setVal('DLOA Date', new Date(contract.dloa_date).toISOString().slice(0, 10));
  } else {
    setVal('DLOA Date', '');
  }
  if (contract.award_date) {
    setVal('Award Date', new Date(contract.award_date).toISOString().slice(0, 10));
  } else {
    setVal('Award Date', '');
  }
  setVal('Awarded Value', contract.contract_value_inr || '');
  setVal('Remarks', contract.remarks || '');

  // Tab 5 EIC Info
  setVal('EIC Name', contract.engineer_in_charge || '');

  // Document URL and Name Inputs
  const contractDocInput = modal.querySelector('#contract-doc-url-input');
  const contractDocNameInput = modal.querySelector('#contract-doc-name-input');
  const corrigendumDocInput = modal.querySelector('#corrigendum-doc-url-input');
  const corrigendumDocNameInput = modal.querySelector('#corrigendum-doc-name-input');
  const dloaDocInput = modal.querySelector('#dloa-doc-url-input');
  const dloaDocNameInput = modal.querySelector('#dloa-doc-name-input');
  const otherDocInput = modal.querySelector('#other-doc-url-input');
  const otherDocNameInput = modal.querySelector('#other-doc-name-input');

  if (contractDocInput) contractDocInput.value = contract.contract_document_url || '';
  if (contractDocNameInput) contractDocNameInput.value = contract.contract_document_name || '';
  if (corrigendumDocInput) corrigendumDocInput.value = contract.corrigendum_document_url || '';
  if (corrigendumDocNameInput) corrigendumDocNameInput.value = contract.corrigendum_document_name || '';
  if (dloaDocInput) dloaDocInput.value = contract.dloa_document_url || '';
  if (dloaDocNameInput) dloaDocNameInput.value = contract.dloa_document_name || '';
  if (otherDocInput) otherDocInput.value = contract.other_document_url || '';
  if (otherDocNameInput) otherDocNameInput.value = contract.other_document_name || '';

  if (window.updateContractDocsUI) {
    window.updateContractDocsUI(
      contract.contract_document_url || '',
      contract.contract_document_name || '',
      contract.corrigendum_document_url || '',
      contract.corrigendum_document_name || '',
      contract.dloa_document_url || '',
      contract.dloa_document_name || '',
      contract.other_document_url || '',
      contract.other_document_name || ''
    );
  }
}

export function readVendorForm() {
  const modal = document.getElementById('modal-vendor');
  if (!modal) return null;

  const getVal = (labelText, selector = 'input, select, textarea') => {
    const el = getFormElementByLabel(modal, labelText, selector);
    return el ? el.value : '';
  };

  const vendor_name = getVal('Name of Firm / Company')?.trim();
  const contact_person = getVal('Name of Contact Person')?.trim();
  const email = getVal('E-mail ID')?.trim() || `${Date.now()}@vendor.local`;
  const phone = getVal('Mobile No')?.trim();
  const address = getVal('Address')?.trim();
  const gst_number = getVal('GSTIN')?.trim();
  const pan_number = getVal('PAN No')?.trim();

  return {
    vendor_name,
    contact_person,
    email,
    phone,
    address,
    gst_number,
    pan_number,
    vendor_code: window.__cmsEditingVendor?.vendor_code || `V-${Date.now().toString().slice(-6)}`,
    status: window.__cmsEditingVendor?.status || 'Active'
  };
}

export function fillVendorForm(vendor) {
  const modal = document.getElementById('modal-vendor');
  if (!modal || !vendor) return;

  const setVal = (labelText, val, selector = 'input, select, textarea') => {
    const el = getFormElementByLabel(modal, labelText, selector);
    if (el) {
      el.value = val !== undefined && val !== null ? val : '';
      return true;
    }
    return false;
  };

  setVal('Name of Firm / Company', vendor.vendor_name);
  setVal('Name of Contact Person', vendor.contact_person || '');
  setVal('E-mail ID', vendor.email || '');
  setVal('Mobile No', vendor.phone || '');
  setVal('Address', vendor.address || '');
  setVal('GSTIN', vendor.gst_number || '');
  setVal('PAN No', vendor.pan_number || '');
}

export function readMonthlyForm() {
  const modal = document.getElementById('modal-monthly');
  if (!modal) return null;

  const getVal = (labelText, selector = 'input, select, textarea') => {
    const el = getFormElementByLabel(modal, labelText, selector);
    return el ? el.value : '';
  };

  const getSelectText = (labelText) => {
    const el = getFormElementByLabel(modal, labelText, 'select');
    return el ? el.selectedOptions?.[0]?.textContent || '' : '';
  };

  const contractNo = getVal('Contract No');
  const monthText = getSelectText('Is Contract Month');
  const monthNum = Number(monthText.replace(/\D/g, '')) || new Date().getMonth() + 1;
  const scheduledQty = Number(getVal('Scheduled Month Qty')) || 0;
  const actualQty = Number(getVal('Actual Quantity Achieved')) || 0;
  const issues = getVal('Remarks');

  let contractId = window.__cmsMonthlyContract?._id;
  if (!contractId && window.__cmsContracts__) {
    const matched = window.__cmsContracts__.find(c => c.contract_number === contractNo);
    if (matched) contractId = matched._id;
  }
  if (!contractId) contractId = contractNo;

  return {
    contract_id: contractId,
    month: monthNum,
    year: new Date().getFullYear(),
    physical_progress_percent: scheduledQty > 0 ? Math.round((actualQty / scheduledQty) * 100) : 0,
    issues_reported: issues
  };
}

export function setupMonthlyContractSelect(contracts, selected) {
  window.__cmsContracts__ = contracts;
  const modal = document.getElementById('modal-monthly');
  if (!modal) return;

  const select = getFormElementByLabel(modal, 'Contract No', 'select');
  if (!select) return;

  const sbuInput = getFormElementByLabel(modal, 'SBU', 'input');
  const typeInput = getFormElementByLabel(modal, 'Contract Type', 'input');

  select.innerHTML = '<option value="">Select contract</option>';
  contracts.forEach((c) => {
    const opt = document.createElement('option');
    opt.value = c._id;
    opt.textContent = c.contract_number;
    select.appendChild(opt);
  });

  const updateFields = (contract) => {
    if (!contract) {
      if (sbuInput) sbuInput.value = '';
      if (typeInput) typeInput.value = '';
      return;
    }

    // Set SBU value
    if (sbuInput) {
      sbuInput.value = contract.department || '';
    }

    // Set Contract Type value
    if (typeInput) {
      typeInput.value = contract.type_of_contract || 'Quantity Based';
    }
  };

  select.onchange = () => {
    const c = contracts.find(item => item._id === select.value);
    updateFields(c);
  };

  if (selected?._id) {
    select.value = selected._id;
    updateFields(selected);
  } else {
    updateFields(null);
  }
}

export function clearContractForm() {
  const modal = document.getElementById('modal-contract');
  if (!modal) return;
  const inputs = modal.querySelectorAll('input, select, textarea');
  inputs.forEach(input => {
    if (input.tagName === 'SELECT') {
      input.selectedIndex = 0;
    } else {
      input.value = '';
    }
  });

  const contractDocInput = modal.querySelector('#contract-doc-url-input');
  const contractDocNameInput = modal.querySelector('#contract-doc-name-input');
  const corrigendumDocInput = modal.querySelector('#corrigendum-doc-url-input');
  const corrigendumDocNameInput = modal.querySelector('#corrigendum-doc-name-input');

  if (contractDocInput) contractDocInput.value = '';
  if (contractDocNameInput) contractDocNameInput.value = '';
  if (corrigendumDocInput) corrigendumDocInput.value = '';
  if (corrigendumDocNameInput) corrigendumDocNameInput.value = '';

  if (window.updateContractDocsUI) {
    window.updateContractDocsUI('', '', '', '');
  }
}

export function clearVendorForm() {
  const modal = document.getElementById('modal-vendor');
  if (!modal) return;
  const inputs = modal.querySelectorAll('input, select, textarea');
  inputs.forEach(input => {
    if (input.tagName === 'SELECT') {
      input.selectedIndex = 0;
    } else {
      input.value = '';
    }
  });
}
