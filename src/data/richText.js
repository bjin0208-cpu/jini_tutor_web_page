export function richTextHtml(value) {
  const escape = text => String(text ?? '').replace(/[&<>"']/g, character => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[character]));
  const runs = Array.isArray(value) ? value : [{text:value}];
  return runs.map(run => run.break ? '<br>' : run.emphasis ? `<em>${escape(run.text)}</em>` : escape(run.text)).join('');
}
