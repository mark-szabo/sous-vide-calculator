export function sizeLabel(label, measurement) {
  const pair = label.trim().match(/^(.*?)([\d¼½¾][\d.¼½¾– -]*\s+(?:in|oz))\s*(?:\/\s*([\d. –-]+(?:cm|g))|\(([\d. –-]+cm)\))$/u);
  if (!pair) return label;

  const [, prefix, imperial, metric, metricRange] = pair;
  return prefix + (measurement === "in" ? imperial : metric ?? metricRange);
}
