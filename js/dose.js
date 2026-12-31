// Calcolo delle dosi. Nessun accesso alla pagina: solo dati in, numeri fuori.

export const standardWeight = (recipe) => recipe.yield.quantity * recipe.yield.unitWeight;

// Grammi di ogni ingrediente per un impasto di `weight` grammi.
// `percents` (indice ingrediente -> %) sostituisce le percentuali della ricetta:
// il peso totale resta quello richiesto, cambia solo come si divide.
export function doughWeights(recipe, weight, percents = {}) {
  const current = recipe.ingredients.map((line, i) => percents[i] ?? line.percent);
  const total = current.reduce((sum, p) => sum + p, 0);
  return current.map((percent) => ({ percent, amount: (weight * percent) / total }));
}

// Somma delle percentuali degli altri ingredienti dello stesso gruppo (es. l'acqua
// già messa nella biga): resta fissa quando si regola la riga `index`.
export function fixedPercent(recipe, index, groupOf) {
  const group = groupOf(recipe.ingredients[index]);
  return recipe.ingredients.reduce(
    (sum, line, i) => (i !== index && groupOf(line) === group ? sum + line.percent : sum), 0);
}

// Quantità fuori dall'impasto (es. acqua della pentola), in proporzione alla dose.
export function extraAmounts(recipe, weight) {
  const scale = weight / standardWeight(recipe);
  return (recipe.extras ?? []).map((line) => line.amount * scale);
}
