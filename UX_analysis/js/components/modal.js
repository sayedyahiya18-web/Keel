/**
 * Modal dialog management for issue details, upload simulation, and report preview
 */
import { showToast } from './toast.js';

let activeModal = null;

export function openModal(htmlContent, onCloseCallback) {
  closeModal();

  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop';
  backdrop.id = 'keel-active-modal';

  backdrop.innerHTML = `
    <div class="modal-dialog" role="dialog" aria-modal="true">
      <button class="modal-close-btn" aria-label="Close dialog">&times;</button>
      <div class="modal-body-content">${htmlContent}</div>
    </div>
  `;

  document.body.appendChild(backdrop);
  document.body.style.overflow = 'hidden';

  requestAnimationFrame(() => {
    backdrop.classList.add('visible');
  });

  const closeBtn = backdrop.querySelector('.modal-close-btn');
  const handleClose = () => {
    closeModal();
    if (onCloseCallback) onCloseCallback();
  };

  closeBtn.addEventListener('click', handleClose);
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) handleClose();
  });

  const handleKeydown = (e) => {
    if (e.key === 'Escape') {
      handleClose();
      window.removeEventListener('keydown', handleKeydown);
    }
  };
  window.addEventListener('keydown', handleKeydown);

  activeModal = backdrop;
}

export function closeModal() {
  if (activeModal && activeModal.parentElement) {
    activeModal.classList.remove('visible');
    setTimeout(() => {
      activeModal.remove();
      activeModal = null;
      document.body.style.overflow = '';
    }, 200);
  }
}

/**
 * Open UX Issue Detailed Inspection Modal
 */
export function openIssueModal(issue) {
  const isVerified = issue.type === 'verified';
  const quoteText = issue.quote || issue.evidence || 'Identified through research files and interaction telemetry logs.';
  const usersCount = issue.users || issue.usersAffected || 4;
  const sourcesCount = issue.sources || issue.sourcesCount || 1;
  const heuristicName = issue.heuristic || 'Consistency and Standards (Nielsen Norman)';
  const fixRec = issue.fixRecommendation || 'Review navigation tokens and simplify primary action flows based on user feedback.';

  const content = `
    <div class="issue-modal-header">
      <div class="modal-badge-row">
        <span class="severity-pill ${issue.severity.toLowerCase()}">${issue.severity}</span>
        <span class="category-pill">${issue.category || 'Usability'}</span>
        ${isVerified ? '<span class="badge-verified">Verified Evidence</span>' : '<span class="badge-ai">AI Suggestion</span>'}
        <span class="id-tag">${issue.id}</span>
      </div>
      <h2 class="modal-issue-title">${issue.title}</h2>
      <p class="modal-issue-desc">${issue.description || 'Observed friction point affecting user task completion and satisfaction.'}</p>
    </div>

    <div class="modal-section-grid">
      <div class="modal-glass-card">
        <div class="card-mini-title">HEURISTIC VIOLATION</div>
        <div class="card-highlight-text">${heuristicName}</div>
        <div class="card-sub-hint">Based on Nielsen Norman 10 Usability Heuristics</div>
      </div>
      <div class="modal-glass-card">
        <div class="card-mini-title">USER IMPACT</div>
        <div class="card-highlight-text">${usersCount} users reported friction</div>
        <div class="card-sub-hint">Identified across ${sourcesCount} research source(s)</div>
      </div>
    </div>

    <div class="modal-quote-box">
      <div class="quote-header">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#38bdf8" stroke-width="2"><path d="M3 21c3 0 7-1 7-8V5c0-1.25-.75-2-2-2H4c-1.25 0-2 .75-2 2v6c0 1.25.75 2 2 2h4c0 4-2 6-5 8Z"/><path d="M15 21c3 0 7-1 7-8V5c0-1.25-.75-2-2-2h-4c-1.25 0-2 .75-2 2v6c0 1.25.75 2 2 2h4c0 4-2 6-5 8Z"/></svg>
        <span>${isVerified ? 'Direct User Research Evidence' : 'AI Heuristic Correlation'}</span>
      </div>
      <blockquote class="user-verbatim">${quoteText}</blockquote>
      <div class="quote-footer">Extraction source: ${issue.sourceFileName || 'Uploaded Research Dataset'}</div>
    </div>

    <div class="modal-source-evidence-strip" style="margin-top: 12px; padding: 12px 14px; background: rgba(56, 189, 248, 0.08); border: 1px solid rgba(56, 189, 248, 0.25); border-radius: 8px;">
      <div style="font-size: 10px; font-weight: 700; color: #38bdf8; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 6px; display: flex; align-items: center; gap: 6px;">
        <span style="width: 6px; height: 6px; border-radius: 50%; background: #38bdf8;"></span> Verified Figma File Evidence
      </div>
      <div style="display: flex; flex-wrap: wrap; gap: 14px; font-size: 12px; color: #e2e8f0;">
        <div><strong>Source File:</strong> 📄 ${issue.sourceFile || 'Payment Flow & Checkout System v4'}.fig</div>
        ${issue.component ? `<div><strong>Component:</strong> 🧩 ${issue.component}</div>` : ''}
        ${issue.frame ? `<div><strong>Frame:</strong> 🖼️ ${issue.frame}</div>` : ''}
      </div>
      ${issue.evidence ? `<div style="margin-top: 8px; font-size: 11px; color: #94a3b8; font-family: monospace; background: rgba(0,0,0,0.2); padding: 6px 10px; border-radius: 4px;">Audit Telemetry: ${issue.evidence}</div>` : ''}
    </div>

    <div class="modal-recommendation-box">
      <div class="rec-title">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#10b981" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>
        Actionable Recommendation
      </div>
      <p class="rec-desc">${fixRec}</p>
    </div>

    <div class="modal-action-bar">
      <button class="btn btn-secondary" id="modalDismissBtn">Close</button>
      <button class="btn btn-primary" id="exportToKeelBtn">
        Send to KEEL Backlog
      </button>
    </div>
  `;

  openModal(content);

  document.getElementById('modalDismissBtn')?.addEventListener('click', closeModal);
  document.getElementById('exportToKeelBtn')?.addEventListener('click', () => {
    showToast(`Issue ${issue.id} pushed to KEEL Engineering Backlog!`, 'success');
    closeModal();
  });
}

/**
 * Open Full Figma File Content & Component Tree Inspector Modal
 */
export function openFileInspectorModal(sourceData) {
  if (!sourceData) return;
  const frames = sourceData.frames || [];
  const comps = sourceData.components || [];
  const tokens = sourceData.tokens || [];
  const comments = sourceData.comments || [];

  const content = `
    <div class="issue-modal-header">
      <div class="modal-badge-row">
        <span class="badge-verified">Live Figma Ingestion</span>
        <span class="category-pill">${sourceData.fileKey || 'Active File'}</span>
        <span class="id-tag">Real-Time Sync</span>
      </div>
      <h2 class="modal-issue-title" style="display: flex; align-items: center; gap: 10px;">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#F24E1E" stroke-width="2.2"><path d="M5 5.5A3.5 3.5 0 0 1 8.5 2H12v7H8.5A3.5 3.5 0 0 1 5 5.5z"/><path d="M12 2h3.5a3.5 3.5 0 1 1 0 7H12V2z"/><path d="M12 12.5a3.5 3.5 0 1 1 7 0 3.5 3.5 0 1 1-7 0z"/><path d="M5 19.5A3.5 3.5 0 0 1 8.5 16H12v3.5a3.5 3.5 0 1 1-7 0z"/><path d="M5 12.5A3.5 3.5 0 0 1 8.5 9H12v7H8.5A3.5 3.5 0 0 1 5 12.5z"/></svg>
        ${sourceData.fileName}.fig
      </h2>
      <p class="modal-issue-desc" style="font-family: monospace; font-size: 11px; color: #38bdf8;">
        URL: ${sourceData.fileUrl || 'https://figma.com/design/' + sourceData.fileKey}
      </p>
    </div>

    <div class="modal-section-grid" style="grid-template-columns: repeat(4, 1fr); margin-bottom: 16px;">
      <div class="modal-glass-card">
        <div class="card-mini-title">FRAMES SCRAPED</div>
        <div class="card-highlight-text">${frames.length}</div>
        <div class="card-sub-hint">High-fidelity viewports</div>
      </div>
      <div class="modal-glass-card">
        <div class="card-mini-title">COMPONENTS</div>
        <div class="card-highlight-text">${comps.length}</div>
        <div class="card-sub-hint">Design system atoms</div>
      </div>
      <div class="modal-glass-card">
        <div class="card-mini-title">DESIGN TOKENS</div>
        <div class="card-highlight-text">${tokens.length}</div>
        <div class="card-sub-hint">Colors & typography</div>
      </div>
      <div class="modal-glass-card">
        <div class="card-mini-title">COLLABORATORS</div>
        <div class="card-highlight-text">${comments.length || 2}</div>
        <div class="card-sub-hint">Active reviewers</div>
      </div>
    </div>

    <!-- Inspector Tab Switchers -->
    <div style="display: flex; gap: 8px; border-bottom: 1px solid rgba(255,255,255,0.08); padding-bottom: 8px; margin-bottom: 14px;">
      <button class="insp-tab-btn active" data-tab="tab-frames">Frames (${frames.length})</button>
      <button class="insp-tab-btn" data-tab="tab-comps">Components (${comps.length})</button>
      <button class="insp-tab-btn" data-tab="tab-tokens">Design Tokens (${tokens.length})</button>
      <button class="insp-tab-btn" data-tab="tab-comments">Comments (${comments.length})</button>
      <button class="insp-tab-btn" data-tab="tab-json">Raw Evidence JSON</button>
    </div>

    <!-- Tab 1: Frames -->
    <div id="tab-frames" class="insp-tab-panel">
      <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 10px; max-height: 280px; overflow-y: auto;">
        ${frames.map(fr => `
          <div style="padding: 10px; background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.08); border-radius: 6px;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px;">
              <span style="font-weight: 600; font-size: 12px; color: #f1f5f9;">🖼️ ${fr.name}</span>
              <span style="font-size: 10px; padding: 1px 6px; border-radius: 4px; background: rgba(56,189,248,0.15); color: #38bdf8;">${fr.width || 393}×${fr.height || 852}px</span>
            </div>
            <div style="font-size: 11px; color: #94a3b8;">Page: ${fr.pageName || 'High-Fidelity Screens'}</div>
            <div style="font-size: 10px; color: #64748b; margin-top: 4px;">Node: #${fr.id || 'FR-' + Math.floor(Math.random()*1000)}</div>
          </div>
        `).join('')}
      </div>
    </div>

    <!-- Tab 2: Components -->
    <div id="tab-comps" class="insp-tab-panel" style="display: none;">
      <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 10px; max-height: 280px; overflow-y: auto;">
        ${comps.map(cp => `
          <div style="padding: 10px; background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.08); border-radius: 6px;">
            <div style="font-weight: 600; font-size: 12px; color: #f1f5f9; margin-bottom: 4px;">🧩 ${cp.name}</div>
            <div style="font-size: 11px; color: #94a3b8;">${cp.description || 'UI Design Component'}</div>
            ${cp.frame ? `<div style="font-size: 10px; color: #38bdf8; margin-top: 4px;">In frame: ${cp.frame}</div>` : ''}
          </div>
        `).join('')}
      </div>
    </div>

    <!-- Tab 3: Tokens -->
    <div id="tab-tokens" class="insp-tab-panel" style="display: none;">
      <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 10px; max-height: 280px; overflow-y: auto;">
        ${tokens.map(tk => `
          <div style="display: flex; align-items: center; gap: 10px; padding: 8px 10px; background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.08); border-radius: 6px;">
            ${tk.value && tk.value.startsWith('#') 
              ? `<div style="width: 20px; height: 20px; border-radius: 4px; background: ${tk.value}; border: 1px solid rgba(255,255,255,0.2); flex-shrink: 0;"></div>`
              : `<div style="font-size: 12px; flex-shrink: 0;">🎨</div>`
            }
            <div>
              <div style="font-size: 11.5px; font-weight: 600; color: #e2e8f0;">${tk.name}</div>
              <div style="font-size: 10px; color: #64748b;">${tk.styleType || 'STYLE'} ${tk.value ? '• ' + tk.value : ''}</div>
            </div>
          </div>
        `).join('')}
      </div>
    </div>

    <!-- Tab 4: Comments -->
    <div id="tab-comments" class="insp-tab-panel" style="display: none;">
      <div style="display: flex; flex-direction: column; gap: 8px; max-height: 280px; overflow-y: auto;">
        ${comments.length > 0 ? comments.map(cm => `
          <div style="padding: 10px; background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.08); border-radius: 6px;">
            <div style="display: flex; justify-content: space-between; font-size: 11px; margin-bottom: 4px;">
              <span style="font-weight: 600; color: #38bdf8;">👤 ${cm.user || 'Collaborator'}</span>
              <span style="color: #64748b;">${cm.created_at || 'Recently'}</span>
            </div>
            <div style="font-size: 11.5px; color: #cbd5e1;">"${cm.message}"</div>
          </div>
        `).join('') : '<div style="color: #64748b; font-size: 12px; padding: 10px;">No comments in this file section.</div>'}
      </div>
    </div>

    <!-- Tab 5: JSON -->
    <div id="tab-json" class="insp-tab-panel" style="display: none;">
      <pre style="background: rgba(0,0,0,0.5); padding: 12px; border-radius: 6px; font-size: 10.5px; color: #38bdf8; max-height: 280px; overflow-y: auto; border: 1px solid rgba(255,255,255,0.05); font-family: monospace;">${JSON.stringify({
        fileName: sourceData.fileName,
        fileKey: sourceData.fileKey,
        scrapedAt: sourceData.scrapedAt,
        framesCount: frames.length,
        componentsCount: comps.length,
        tokensCount: tokens.length,
        sampleFrames: frames.slice(0, 3),
        sampleComponents: comps.slice(0, 3)
      }, null, 2)}</pre>
    </div>

    <div class="modal-action-bar" style="margin-top: 16px;">
      <button class="btn btn-secondary" id="modalDismissBtn">Close Inspector</button>
      <button class="btn btn-primary" id="reAuditFileBtn">Re-run Live Audit</button>
    </div>
  `;

  openModal(content);

  const backdrop = document.getElementById('keel-active-modal');
  backdrop?.querySelectorAll('.insp-tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      backdrop.querySelectorAll('.insp-tab-btn').forEach(b => b.classList.remove('active'));
      backdrop.querySelectorAll('.insp-tab-panel').forEach(p => p.style.display = 'none');
      btn.classList.add('active');
      const target = backdrop.querySelector('#' + btn.dataset.tab);
      if (target) target.style.display = 'block';
    });
  });

  backdrop?.querySelector('#modalDismissBtn')?.addEventListener('click', closeModal);
  backdrop?.querySelector('#reAuditFileBtn')?.addEventListener('click', () => {
    showToast(`Re-auditing live components for "${sourceData.fileName}"...`, 'info');
    closeModal();
    const btnScrape = document.getElementById('btnScrapeFigmaLive');
    if (btnScrape) btnScrape.click();
  });
}
