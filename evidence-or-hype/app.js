'use strict';
const $=id=>document.getElementById(id), esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pages=['Learn','Practice Together','Investigate Independently','Research Toolkit'];let page='Learn',mode='team',step=0;const positions={team:0,individual:0};let state={team:{},individual:{}};try{let x=JSON.parse(localStorage.getItem('claim-v1'));if(x?.team&&x?.individual)state=x}catch(e){};
const save=()=>{try{localStorage.setItem('claim-v1',JSON.stringify(state));$('status').textContent='Progress saved on this browser.'}catch(e){$('status').textContent='Browser storage unavailable. Export a JSON backup now.'}};
const refs=`<p><a href="https://pubmed.ncbi.nlm.nih.gov/">PubMed</a> · <a href="https://scholar.google.com/">Google Scholar</a> · <a href="https://www.cochranelibrary.com/">Cochrane Library</a> · <a href="https://www.fda.gov/">FDA</a> · <a href="https://ods.od.nih.gov/">NIH Office of Dietary Supplements</a> · <a href="https://clinicaltrials.gov/">ClinicalTrials.gov</a></p>`;
const stages=['Clarify','Locate','Appraise','Integrate','Make and communicate'];
const fields=[[
['name','Student name or team identifier','input'],['prior','Practice claim and one lesson from practice (individual mode only)'],['claim','Exact claim you will investigate'],['relevance','Why is this question relevant? Who or what is affected?'],['belief','Before searching: what do you expect to find and why?'],['confidence','Initial confidence','select',['Unsure','Low','Moderate','High']]],
[['promo','Original public claim URL or citation','input'],['origin','Who made the claim? What are their qualifications, incentives or conflicts?'],['search','Search terms and databases used'],['source1','Evidence source 1: title, author/year, URL or DOI'],['source2','Evidence source 2: title, author/year, URL or DOI']],
[['study1','Source 1: design, population, comparison, findings and limitations'],['study2','Source 2: design, population, comparison, findings and limitations'],['compare','Where do the sources agree or disagree? What can they not establish?']],
[['apply','Describe a hypothetical person or professional situation. How do circumstances, preferences and feasibility affect applicability?'],['risk','What is known or unknown about safety? Is regulation relevant? What is outside your professional scope?']],
[['rating','Evidence judgment','select',['Well supported','Conditionally supported','Preliminary','Insufficient evidence','Contradicted']],['reason','Justify your judgment using specific findings and limitations'],['response','Explain your conclusion to the hypothetical person in plain language'],['monitor','What new evidence or outcome would lead you to reconsider?'],['reflection','What changed or did not change in your understanding? How will you transfer this process?'],['ai','AI use: if used, explain how you verified its output; otherwise state not used']]];
const hints=['Turn a broad topic into a specific, testable question. Specify population, intervention or exposure, comparison and outcome when relevant. Record your initial view before searching.','Find the original claim and two independent credible evidence sources, including at least one research-based source. Open each yourself. A trial registration is not a finding. Stop when you have enough to justify a bounded conclusion; acknowledge gaps.','Distinguish human, animal and laboratory research. Consider sample, comparison, measurement, effect size, uncertainty, funding and relevance. A review is not automatically high quality. Association is not causation.','Research is one input alongside expertise and individual circumstances. Do not prescribe medications or experimental substances. Regulatory status, effectiveness and safety are separate questions.','Acknowledge uncertainty. Insufficient evidence is not proof of no effect. Use specific evidence rather than popularity. A change of mind is not required.'];

const practiceFields = [
  ['name', 'Team identifier', 'input'],
  ['claim', 'Write the exact claim your team will investigate'],
  ['promo', 'Where did the claim appear? Include the original link or citation.'],
  ['source1', 'Find one independent evidence source. Record its title and link.'],
  ['study1', 'What did the source find, and what is one limitation?'],
  ['reason', 'What can you say about the claim based on this evidence?']
];

fields[0][0][1] = 'Student name';
fields[0][1][1] = 'What did you learn from team practice?';
fields[0][2][1] = 'Write the exact public claim you will investigate. If you select a topic, replace it with a specific claim.';
fields[1][0][1] = 'Original promotional or public claim: URL or citation';
fields[1][3][1] = 'Independent evidence source 1: title, author/year, URL or DOI';
fields[1][4][1] = 'Independent evidence source 2: title, author/year, URL or DOI';

const directions = [
  'State the exact claim and who or what it concerns. Record your initial expectation and confidence before you search for evidence.',
  'Trace the original claim to the person or organization promoting it. Then find two distinct, credible sources independent of that promotion. Include at least one research-based source. Record how you found them.',
  'For each source, explain what was studied, what it found and what limits the conclusion. Compare where the sources agree or disagree.',
  'Apply the evidence to a realistic hypothetical situation. Explain how individual circumstances, feasibility and safety affect your judgment.',
  'Make a judgment and support it with specific findings. Communicate it in plain language, identify what would change it and reflect on your process.'
];

const style = document.createElement('style');
style.textContent = `
  #nav { position: sticky; top: 0; z-index: 5; background: #193e42; padding: 8px max(12px, calc((100% - 1000px) / 2)); }
  #active-step { flex-basis: 100%; grid-column: 1 / -1; color: white; font-size: .9rem; }
  #nav button { flex: 0 1 auto; }
  .step-nav button[aria-current="step"] { background: #f4d6a2; color: #193e42; }
  .step-nav button { padding: 6px 10px; }
  .activity-heading { scroll-margin-top: 145px; }
  .report-section h3, .report-summary { background: #e6e6e6; padding: 10px; }
  .report table { width: 100%; table-layout: fixed; border-collapse: collapse; }
  .report th, .report td { text-align: left; vertical-align: top; border: 1px solid #555; padding: 9px; white-space: pre-wrap; overflow-wrap: anywhere; }
  .report th { background: #e6e6e6; }
  @media (max-width: 580px) {
    #nav { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 4px; }
    #nav button { padding: 4px; font-size: .9rem; min-height: 38px; }
  }
  @media print {
    body:not(.report-ready) main { display: none; }
    .report { font-size: 10.5pt; line-height: 1.4; }
    .report-section h3, .report-summary, .report th { print-color-adjust: exact; -webkit-print-color-adjust: exact; }
    .report h3, .report h4 { break-after: avoid; }
    .report thead { display: table-header-group; }
  }`;
document.head.append(style);
document.querySelector('header').after($('nav'));

function focusHeading(scroll = false) {
  const target = document.querySelector('.activity-heading') || $('main');
  if (scroll) target.scrollIntoView({block: 'start'});
  target.focus({preventScroll: true});
}

function go(nextPage) {
  page = nextPage;
  if (page === pages[1] || page === pages[2]) {
    mode = page === pages[1] ? 'team' : 'individual';
    step = mode === 'individual' && claimIssue() ? 0 : positions[mode];
  }
  render();
  focusHeading(true);
}

function render() {
  document.body.classList.remove('report-ready');
  $('nav').innerHTML = pages.map(p => `<button class="secondary" ${p === page ? 'aria-current="true"' : ''} data-page="${p}">${p}</button>`).join('') + '<span id="active-step" hidden></span>';
  $('nav').querySelectorAll('button').forEach(button => button.onclick = () => go(button.dataset.page));
  if (page === pages[1] || page === pages[2]) return investigation();
  if (page === pages[0]) return guide();
  $('content').innerHTML = `<section><h2 class="activity-heading" tabindex="-1">Research toolkit</h2>${refs}
    <h3>Choose evidence to match the question</h3>
    <p>Effectiveness: controlled studies and syntheses. Measurement: validation studies. Safety: surveillance and clinical studies. Mechanism: laboratory research. Experience: qualitative research. Approval: official regulatory records.</p>
    <h3>Search strategically</h3><p>Combine the intervention, population and outcome. Try synonyms, read accessible studies and follow references.</p>
    <h3>Using AI to search</h3><p>AI can suggest search terms or clarify vocabulary. Open and verify the original sources yourself.</p></section>${toolkitBank()}`;
  initToolkit();
}

const practiceClaim = () => state.team.claim?.trim() || state.individual.practiceClaim?.trim() || '';
const normalize = value => value.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

function claimIssue() {
  const prior = practiceClaim();
  const claim = state.individual.claim?.trim();
  if (!prior) return 'Enter the claim your team practiced.';
  if (!claim) return 'Enter the specific claim you will investigate.';
  if (normalize(prior) === normalize(claim)) return 'Choose a different claim from the one your team practiced.';
  return '';
}

function missingAt(index) {
  const missing = fields[index].filter(([key]) => !state.individual[key]?.trim()).map(([, label]) => label);
  if (index === 0 && claimIssue() && (practiceClaim() === '' || state.individual.claim?.trim())) {
    missing.unshift(claimIssue());
  }
  return missing;
}

function fieldMarkup([key, label, type, options], data) {
  const value = esc(data[key]);
  const attrs = `id="${key}" data-field="${key}"`;
  const control = type === 'input' ? `<input ${attrs} value="${value}">`
    : type === 'select' ? `<select ${attrs}><option value="">Choose</option>${options.map(option =>
      `<option ${data[key] === option ? 'selected' : ''}>${esc(option)}</option>`).join('')}</select>`
    : `<textarea ${attrs}>${value}</textarea>`;
  return `<label for="${key}">${esc(label)}</label>${control}`;
}

const bankMarkup = `<label for="filter">Search the claim bank</label><input id="filter" placeholder="e.g. creatine">
  <label for="bank">Choose a topic to help you find a specific claim</label><select id="bank"></select>`;

function updateProgress() {
  document.querySelectorAll('[data-step]').forEach(button => {
    const index = Number(button.dataset.step);
    const count = missingAt(index).length;
    button.textContent = `${'CLAIM'[index]} · ${stages[index]}${count ? ` (${count} to address)` : ''}`;
  });
  if ($('missing')) {
    const missing = missingAt(step);
    $('missing').innerHTML = missing.length
      ? `<p><strong>Still to address in this step</strong></p><ul>${missing.map(label => `<li>${esc(label)}</li>`).join('')}</ul>`
      : '<p>All responses entered for this step.</p>';
  }
}

function investigation() {
  document.body.classList.remove('report-ready');
  const data = state[mode];
  const team = mode === 'team';
  const recorded = state.team.claim?.trim();
  const legacy = fields.flat().filter(([key]) => data[key]?.trim() && !practiceFields.some(([id]) => id === key));
  $('active-step').hidden = team;
  $('active-step').textContent = `Step ${step + 1} of 5 · ${stages[step]}`;
  $('content').innerHTML = `
    <section>
      <h2 class="activity-heading" tabindex="-1">${team ? 'Practice Together' : 'Investigate Independently'}</h2>
      <p>${team ? 'Complete one short worksheet as a team. Save a JSON backup so each person can recover the practice claim when starting the independent investigation.' : 'Complete your own CLAIM investigation using a different claim. Submit your independent PDF in Canvas.'}</p>
      ${team ? '' : `<nav class="step-nav" aria-label="CLAIM steps">${stages.map((_, index) =>
        `<button class="secondary" data-step="${index}" ${index === step ? 'aria-current="step"' : ''}></button>`).join('')}</nav>`}
    </section>
    <section>
      ${team ? '' : `<h3>${'CLAIM'[step]} · ${stages[step]}</h3><p>${directions[step]}</p>`}
      ${!team && step === 0 ? recorded
        ? `<p><strong>Claim from your team worksheet</strong><br>${esc(recorded)}</p>`
        : fieldMarkup(['practiceClaim', 'What claim did your team practice? Enter it here if you worked on another device.', 'input'], data) : ''}
      ${team || step === 0 ? bankMarkup : ''}
      ${!team && step === 1 ? refs + `<details><summary>Research pathway for your selected topic</summary>${pathwayMarkup(data.claim || '')}</details>` : ''}
      ${!team ? `<details><summary>More guidance</summary><p>${chapters[step+2][1]}</p><p>${chapters[step+2][2]}</p><p>${hints[step]}</p></details>` : ''}
      ${(team ? practiceFields : fields[step]).map(field => fieldMarkup(field, data)).join('')}
      ${team && legacy.length ? `<details><summary>Additional responses from an earlier team worksheet</summary>
        ${legacy.map(([key, label]) => `<h3>${esc(label)}</h3><div class="answer">${esc(data[key])}</div>`).join('')}</details>` : ''}
      ${team ? '' : '<div id="missing"></div><p id="step-error" role="alert"></p>'}
    </section>
    <section class="no-print">
      <nav aria-label="Activity actions">
        ${team ? '<button id="handoff">Start independent investigation</button>' :
          `${step > 0 ? '<button id="prev">Previous</button>' : ''}${step < 4 ? '<button id="next">Next</button>' : ''}
          <button id="review">Review independent report</button>`}
        <button class="secondary" id="backup">Download JSON backup</button>
      </nav>
      <label for="restore">Restore JSON backup (replaces both saved investigations)</label>
      <input type="file" id="restore" accept=".json,application/json">
    </section>`;
  document.querySelectorAll('[data-field]').forEach(control => control.oninput = () => {
    data[control.dataset.field] = control.value;
    save();
    updateProgress();
  });
  if ($('bank')) {
    const populate = () => {
      const query = $('filter').value.toLowerCase();
      $('bank').innerHTML = '<option value="">Choose a topic</option>' + Object.entries(categories).map(([category, topics]) => {
        const matches = topics.split('|').filter(topic => (category + ' ' + topic).toLowerCase().includes(query));
        return matches.length ? `<optgroup label="${esc(category)}">${matches.map(topic => `<option>${esc(topic)}</option>`).join('')}</optgroup>` : '';
      }).join('');
    };
    populate();
    $('filter').oninput = populate;
    $('bank').onchange = () => {
      if (!$('bank').value) return;
      $('claim').value = $('bank').value;
      $('claim').oninput();
      $('claim').focus();
    };
  }
  document.querySelectorAll('[data-step]').forEach(button => button.onclick = () => move(Number(button.dataset.step)));
  if ($('handoff')) $('handoff').onclick = () => go(pages[2]);
  if ($('prev')) $('prev').onclick = () => move(step - 1);
  if ($('next')) $('next').onclick = () => move(step + 1);
  if ($('review')) $('review').onclick = review;
  $('backup').onclick = () => download('claim-backup.json', JSON.stringify(state, null, 2), 'application/json');
  $('restore').onchange = restore;
  updateProgress();
}

async function restore(event) {
  const input = event.target;
  const file = input.files[0];
  if (!file) return;
  try {
    const backup = JSON.parse(await file.text());
    if (!['team', 'individual'].every(key => backup?.[key] && typeof backup[key] === 'object' &&
      !Array.isArray(backup[key]) && Object.values(backup[key]).every(value => typeof value === 'string'))) throw Error();
    if (!confirm('Replace both saved investigations with this backup?')) return;
    state = backup;
    if (mode === 'individual' && claimIssue()) step = positions.individual = 0;
    save();
    investigation();
    focusHeading();
  } catch {
    $('status').textContent = 'Invalid backup. Existing work retained.';
  } finally {
    input.value = '';
  }
}

function move(index) {
  const issue = index > 0 && claimIssue();
  if (issue) {
    $('step-error').textContent = issue;
    $(practiceClaim() ? 'claim' : 'practiceClaim').focus();
    return;
  }
  step = positions.individual = index;
  investigation();
  focusHeading(true);
}

function download(name, contents, type) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([contents], {type}));
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

function review() {
  const data = state.individual;
  const missing = fields.map((_, index) => missingAt(index));
  const answer = key => esc(data[key]?.trim() || 'Not answered');
  const item = ([key, label]) => `<h4>${esc(label)}</h4><div class="answer">${answer(key)}</div>`;
  const evidence = `<table>
    <caption>Independent evidence comparison</caption>
    <thead><tr><th scope="col">Source 1</th><th scope="col">Source 2</th></tr></thead>
    <tbody><tr><td>${answer('source1')}</td><td>${answer('source2')}</td></tr>
    <tr><td>${answer('study1')}</td><td>${answer('study2')}</td></tr></tbody>
  </table>`;
  document.body.classList.add('report-ready');
  $('active-step').hidden = true;
  $('content').innerHTML = `<section class="no-print">
    <h2 class="activity-heading" tabindex="-1">Review independent report</h2>
    <p>${missing.some(list => list.length) ? 'Review any gaps before saving your PDF.' : 'All required responses have been entered.'}</p>
    ${missing.map((list, index) => list.length ? `<details><summary>${stages[index]} · ${list.length} to address</summary>
      <ul>${list.map(label => `<li>${esc(label)}</li>`).join('')}</ul></details>` : '').join('')}
    <button id="edit">Return to editing</button> <button id="print">Print / save PDF</button>
    <button id="txt">Accessible text export</button>
  </section>
  <section class="report">
    <h2>Evidence or Hype? Independent investigation</h2><p class="report-identifier">EXS101 · Evidence or Hype?</p>
    <div class="report-summary"><strong>${answer('name')}</strong><br>Claim: ${answer('claim')}<br>Evidence judgment: ${answer('rating')}</div>
    <div class="report-section"><h3>C · Clarify</h3><p><strong>Practice claim</strong><br>${esc(practiceClaim() || 'Not entered')}</p>
    ${fields[0].slice(3).map(item).join('')}${item(fields[0][1])}</div>
    <div class="report-section"><h3>L · Locate</h3>${fields[1].slice(0, 3).map(item).join('')}</div>
    <div class="report-section"><h3>A · Appraise</h3>${evidence}${item(fields[2][2])}</div>
    ${fields.slice(3).map((group, index) => `<div class="report-section"><h3>${'IM'[index]} · ${stages[index + 3]}</h3>
      ${group.filter(([key]) => key !== 'rating').map(item).join('')}</div>`).join('')}
  </section>`;
  $('edit').onclick = () => { investigation(); focusHeading(true); };
  $('print').onclick = () => window.print();
  $('txt').onclick = () => download('evidence-investigation.txt',
    ['Practice claim\n' + practiceClaim(), ...fields.flat().map(([key, label]) =>
      label + '\n' + (data[key] || 'Not answered'))].join('\n\n'), 'text/plain');
  focusHeading(true);
}

render();
