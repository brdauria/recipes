import { doughWeights, extraAmounts, fixedPercent } from './dose.js';

const picker = document.getElementById('picker');
const main = document.getElementById('recipe');

let catalog;
let store;
let tools;
let chosenTools; // gruppo -> strumento scelto; resta passando da una ricetta all'altra
let recipe;
let state; // { quantity, weight, percents } — percents: scelte dell'utente, senza strumenti

const esc = (text) => String(text).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const format = (n, decimals) =>
  n.toLocaleString('it-IT', { maximumFractionDigits: decimals, useGrouping: false });
const formatPercent = (p) => `${format(p, p < 1 ? 2 : p < 10 ? 1 : 0)}%`;
const parse = (text) => Number(text.trim().replace(',', '.'));
const groupOf = (line) => store.get(line.ingredient).group ?? line.ingredient;
const $ = (selector) => main.querySelector(selector);

/* ---------- Elenco ricette ---------- */

function renderPicker() {
  picker.innerHTML = catalog.recipes
    .map((r) => `
      <li><a href="#${esc(r.id)}">
        <img src="${esc(r.image)}" alt="" width="130" height="130">
        <span>${esc(r.name)}</span>
      </a></li>`)
    .join('');
}

function markSelected(smooth) {
  for (const link of picker.querySelectorAll('a')) {
    if (link.hash === `#${recipe.id}`) {
      link.setAttribute('aria-current', 'true');
      // Si muove solo l'elenco, mai la pagina.
      const item = link.getBoundingClientRect();
      const box = picker.getBoundingClientRect();
      picker.scrollBy({
        left: picker.scrollWidth > picker.clientWidth
          ? item.left + item.width / 2 - (box.left + box.width / 2) : 0,
        top: picker.scrollHeight > picker.clientHeight
          ? item.top + item.height / 2 - (box.top + box.height / 2) : 0,
        behavior: smooth && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'instant',
      });
    } else {
      link.removeAttribute('aria-current');
    }
  }
}

/* ---------- Ricetta ---------- */

const row = (line, kind, i) => {
  const item = store.get(line.ingredient);
  return `
    <li class="ingredient">
      <img src="${esc(item.image)}" alt="" width="130" height="130">
      <div class="ingredient-name"><b>${esc(item.name)}</b>${
        item.description === item.name ? '' : `<span>${esc(item.description)}</span>`}</div>
      <div class="ingredient-amount"><output data-${kind}="${i}"></output>${
        kind === 'dough' ? `<span data-percent="${i}"></span>` : ''}</div>
    </li>`;
};

function ingredientSections() {
  const phases = new Map();
  recipe.ingredients.forEach((line, i) => {
    const phase = line.phase ?? '';
    phases.set(phase, (phases.get(phase) ?? '') + row(line, 'dough', i));
  });
  let html = '';
  for (const [phase, rows] of phases) {
    html += `${phase ? `<h3>${esc(phase)}</h3>` : ''}<ul class="ingredients">${rows}</ul>`;
  }
  if (recipe.extras) {
    html += `<h3>Fuori dall’impasto</h3>
      <ul class="ingredients">${recipe.extras.map((line, i) => row(line, 'extra', i)).join('')}</ul>`;
  }
  return html;
}

// Riga chiusa con la scelta attuale; aprendola compaiono i pulsanti.
const choice = (label, valueAttribute, body) => `
  <details class="choice">
    <summary><span>${esc(label)}</span><span class="choice-value" ${valueAttribute}></span></summary>
    <div class="choice-body" role="radiogroup" aria-label="${esc(label)}">${body}</div>
  </details>`;

const valueHtml = (value, note) => `${esc(value)}${note ? ` <small>${esc(note)}</small>` : ''}`;
const toolNote = (tool) =>
  (tool.hydration ? `+${tool.hydration}% acqua` : tool.weight ? `${tool.weight} g` : '');

function toolControls() {
  return (recipe.tools ?? [])
    .map((id) => {
      const group = tools.get(id);
      return choice(group.name, `data-tool-value="${esc(id)}"`, `
          <div class="segments">${group.options
            .map((tool) => `
              <label>
                <input type="radio" name="tool-${esc(id)}" value="${esc(tool.id)}" data-tool="${esc(id)}"${tool === chosenTools.get(id) ? ' checked' : ''}>
                <span>${valueHtml(tool.name, toolNote(tool))}</span>
              </label>`)
            .join('')}
          </div>`);
    })
    .join('');
}

// Punti di idratazione aggiunti dagli strumenti scelti per questa ricetta.
const toolHydration = () =>
  (recipe.tools ?? []).reduce((sum, id) => sum + (chosenTools.get(id).hydration ?? 0), 0);

// Peso di un'unità: quello della teglia scelta, se la ricetta ne usa una.
const unitWeight = () =>
  (recipe.tools ?? []).map((id) => chosenTools.get(id).weight).find(Boolean) ?? recipe.yield.unitWeight;
const baseWeight = () => recipe.yield.quantity * unitWeight();

// Percentuali effettive: ricetta o scelta dell'utente, più l'effetto degli strumenti.
function currentPercents() {
  const extra = toolHydration();
  return Object.fromEntries(recipe.ingredients.map((line, i) =>
    [i, (state.percents[i] ?? line.percent) + (line.adjust ? extra : 0)]));
}

function adjustControls() {
  return recipe.ingredients
    .map((line, i) => {
      if (!line.adjust?.options) return '';
      // I pulsanti indicano il totale del gruppo, anche se è diviso in più fasi.
      const fixed = fixedPercent(recipe, i, groupOf);
      const base = fixed + line.percent;
      const options = [...line.adjust.options, base].sort((a, b) => a - b);
      return choice(line.adjust.label, `data-adjust-value="${i}"`, `
          <div class="segments">${options
            .map((p) => `
              <label>
                <input type="radio" name="adjust-${i}" value="${p}" data-adjust="${i}"${p === base ? ' checked' : ''}>
                <span><b data-option="${p}"></b>${p === base ? '<small>base</small>' : ''}</span>
              </label>`)
            .join('')}
          </div>
          ${fixed ? `<p class="hint" data-total="${i}"></p>` : ''}`);
    })
    .join('');
}

function renderRecipe() {
  const [, many] = recipe.yield.unit;
  document.title = `${recipe.name} · Le ricette di Bernardo`;
  main.innerHTML = `
    <header class="recipe-head">
      <img src="${esc(recipe.image)}" alt="" width="130" height="130">
      <div>
        <h1>${esc(recipe.name)}</h1>
        <p>${esc(recipe.description)}</p>
        ${recipe.source ? `<a href="${esc(recipe.source)}" target="_blank" rel="noopener">Ricetta originale</a>` : ''}
      </div>
    </header>
    <section class="dose" aria-label="Dose">
      <div class="dose-fields">
        <div class="field">
          <label for="quantity">${esc(many)}</label>
          <div class="control">
            <button type="button" data-step="-1" aria-label="Diminuisci ${esc(many)}">−</button>
            <input id="quantity" inputmode="decimal" autocomplete="off" enterkeyhint="done">
            <button type="button" data-step="1" aria-label="Aumenta ${esc(many)}">+</button>
          </div>
        </div>
        <div class="field">
          <label for="weight">Peso totale</label>
          <div class="control">
            <input id="weight" inputmode="decimal" autocomplete="off" enterkeyhint="done">
            <span class="unit">g</span>
          </div>
        </div>
      </div>
      <p class="hint" id="unit-weight"></p>
      ${toolControls()}
      ${adjustControls()}
      <button type="button" class="reset" id="reset">Torna alla dose base</button>
    </section>
    <section class="list" aria-label="Ingredienti">
      <h2>Ingredienti <span>100% = ${esc(recipe.percentOf)}</span></h2>
      ${ingredientSections()}
    </section>`;
}

// Aggiorna i numeri; il campo in cui si sta scrivendo (`editing`) non viene toccato.
function update(editing) {
  if (editing !== 'quantity') $('#quantity').value = format(state.quantity, 1);
  if (editing !== 'weight') $('#weight').value = format(state.weight, 0);
  $('#unit-weight').textContent = `${format(unitWeight(), 1)} g per ${recipe.yield.unit[0]}`;

  const dough = doughWeights(recipe, state.weight, currentPercents());
  dough.forEach(({ percent, amount }, i) => {
    const item = store.get(recipe.ingredients[i].ingredient);
    $(`[data-dough="${i}"]`).textContent = `${format(amount, item.decimals)} ${item.unit}`;
    $(`[data-percent="${i}"]`).textContent = formatPercent(percent);
  });
  // I pulsanti mostrano l'idratazione reale, strumento compreso.
  main.querySelectorAll('[data-option]').forEach((label) => {
    label.textContent = formatPercent(Number(label.dataset.option) + toolHydration());
  });
  main.querySelectorAll('[data-tool-value]').forEach((value) => {
    const tool = chosenTools.get(value.dataset.toolValue);
    value.innerHTML = valueHtml(tool.name, toolNote(tool));
  });
  main.querySelectorAll('[data-adjust-value]').forEach((value) => {
    const i = Number(value.dataset.adjustValue);
    value.innerHTML = valueHtml(
      formatPercent(fixedPercent(recipe, i, groupOf) + dough[i].percent), i in state.percents ? '' : 'base');
  });
  main.querySelectorAll('[data-total]').forEach((hint) => {
    const line = recipe.ingredients[hint.dataset.total];
    const item = store.get(line.ingredient);
    const total = dough.reduce(
      (sum, { amount }, i) => (groupOf(recipe.ingredients[i]) === groupOf(line) ? sum + amount : sum), 0);
    hint.textContent = `${item.name} in totale: ${format(total, item.decimals)} ${item.unit}`;
  });
  extraAmounts(recipe, state.weight).forEach((amount, i) => {
    const item = store.get(recipe.extras[i].ingredient);
    $(`[data-extra="${i}"]`).textContent = `${format(amount, item.decimals)} ${item.unit}`;
  });

  const isBase = state.weight === baseWeight() && Object.keys(state.percents).length === 0;
  $('#reset').hidden = isBase;
}

function setQuantity(quantity, editing) {
  state.quantity = quantity;
  state.weight = quantity * unitWeight();
  update(editing);
}

function setWeight(weight, editing) {
  state.weight = weight;
  state.quantity = weight / unitWeight();
  update(editing);
}

function openRecipe(smooth) {
  const id = decodeURIComponent(location.hash.slice(1)) || catalog.defaultRecipe;
  recipe = catalog.recipes.find((r) => r.id === id)
    ?? catalog.recipes.find((r) => r.id === catalog.defaultRecipe);
  state = { quantity: recipe.yield.quantity, weight: baseWeight(), percents: {} };
  renderRecipe();
  update();
  markSelected(smooth);
}

/* ---------- Eventi ---------- */

main.addEventListener('input', ({ target }) => {
  if (target.dataset.tool) {
    const group = tools.get(target.dataset.tool);
    chosenTools.set(group.id, group.options.find((tool) => tool.id === target.value));
    setQuantity(state.quantity); // un'altra teglia cambia il peso totale
    return;
  }
  if (target.dataset.adjust) {
    const i = Number(target.dataset.adjust);
    if (target.defaultChecked) delete state.percents[i];
    else state.percents[i] = Number(target.value) - fixedPercent(recipe, i, groupOf);
    update();
    return;
  }
  const value = parse(target.value);
  if (!(value > 0 && Number.isFinite(value))) return;
  if (target.id === 'quantity') setQuantity(value, 'quantity');
  if (target.id === 'weight') setWeight(value, 'weight');
});

// Uscendo dal campo si riscrive l'ultimo valore valido.
main.addEventListener('focusout', ({ target }) => {
  if (target.id === 'quantity' || target.id === 'weight') update();
});

main.addEventListener('focusin', ({ target }) => {
  if (target.id === 'quantity' || target.id === 'weight') target.select();
});

main.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' && event.target.matches('.control input')) event.target.blur();
});

main.addEventListener('click', ({ target }) => {
  const button = target.closest('button');
  if (!button) return;
  if (button.id === 'reset') {
    state.percents = {};
    main.querySelectorAll('[data-adjust]').forEach((input) => { input.checked = input.defaultChecked; });
    setQuantity(recipe.yield.quantity);
    $('#quantity').closest('.control').querySelector('button').focus({ preventScroll: true });
    return;
  }
  // Va al gradino successivo: 2,3 -> 2,5 -> 3 (interi da 10 in su).
  const direction = Number(button.dataset.step);
  const step = recipe.yield.quantity < 10 ? 0.5 : 1;
  const steps = Number((state.quantity / step).toFixed(6));
  const next = direction > 0 ? Math.floor(steps) + 1 : Math.ceil(steps) - 1;
  if (next > 0) setQuantity(next * step);
});

window.addEventListener('hashchange', () => openRecipe(true));

/* ---------- Avvio ---------- */

async function load(path) {
  const response = await fetch(path);
  if (!response.ok) throw new Error(`${path}: ${response.status}`);
  return response.json();
}

try {
  const [recipes, ingredients, toolGroups] = await Promise.all(
    ['recipes', 'ingredients', 'tools'].map((name) => load(`data/${name}.json`)));
  catalog = recipes;
  store = new Map(ingredients.map((item) => [item.id, item]));
  tools = new Map(toolGroups.map((group) => [group.id, group]));
  chosenTools = new Map(toolGroups.map((group) =>
    [group.id, group.options.find((tool) => tool.id === group.default)]));
  renderPicker();
  openRecipe(false);
} catch (error) {
  console.error(error);
  main.innerHTML = '<p class="message">Non riesco a caricare le ricette. Controlla la connessione e ricarica la pagina.</p>';
}
