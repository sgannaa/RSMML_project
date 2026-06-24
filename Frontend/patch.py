import re

with open('/Users/saanviganna/Desktop/RSMML_CMS/Frontend/index.html', 'r') as f:
    content = f.read()

# Add ID to contracts tbody
content = content.replace('<thead><tr><th>Status</th><th>SBU</th><th>Contract No</th><th>Contract Date</th><th>dloa_no</th><th>DLOA Date</th><th>Award Date</th><th>Action</th></tr></thead>\n            <tbody>', '<thead><tr><th>Status</th><th>SBU</th><th>Contract No</th><th>Contract Date</th><th>dloa_no</th><th>DLOA Date</th><th>Award Date</th><th>Action</th></tr></thead>\n            <tbody id="contracts-table-body">')

# Inject script before </body>
script_to_inject = """
<!-- API Integration Script -->
<script>
async function loadContractsFromBackend() {
  try {
    const response = await fetch('http://localhost:5001/api/contracts');
    const data = await response.json();
    if (data && data.contracts) {
      const tbody = document.getElementById('contracts-table-body');
      if (tbody) {
        tbody.innerHTML = ''; // Clear hardcoded data
        data.contracts.forEach(c => {
          const row = document.createElement('tr');
          const statusDot = c.contract_status === 'Active' ? 'sd-green' : (c.contract_status === 'Pending' ? 'sd-amber' : 'sd-gray');
          row.innerHTML = `
            <td><span class="status-dot ${statusDot}"></span></td>
            <td>${c.department || 'Corporate Office'}</td>
            <td class="mono">${c.contract_number || '—'}</td>
            <td>${c.contract_date ? new Date(c.contract_date).toLocaleDateString('en-GB') : '—'}</td>
            <td>${c.dloa_no || '—'}</td>
            <td>${c.dloa_date ? new Date(c.dloa_date).toLocaleDateString('en-GB') : '—'}</td>
            <td>${c.award_date ? new Date(c.award_date).toLocaleDateString('en-GB') : '—'}</td>
            <td><span style="display:flex;gap:6px"><button class="btn-icon" onclick="openModal('modal-contract')"><svg fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24" width="14" height="14"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg></button></span></td>
          `;
          tbody.appendChild(row);
        });
        
        // Update dashboard KPI
        const activeCount = document.getElementById('v2');
        if (activeCount) activeCount.innerText = data.contracts.length;
      }
    }
  } catch (err) {
    console.error('Error fetching contracts:', err);
  }
}

// Call this function when dashboard is shown
const originalGoToDashboard = goToDashboard;
goToDashboard = function() {
  originalGoToDashboard();
  loadContractsFromBackend();
};
</script>
</body>
"""

content = content.replace('</body>', script_to_inject)

with open('/Users/saanviganna/Desktop/RSMML_CMS/Frontend/index.html', 'w') as f:
    f.write(content)
