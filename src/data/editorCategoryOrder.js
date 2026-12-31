// Reusable ID-based reorder for any page's editable category collection.
export function reorderEditorCategory(items, sourceId, targetId, after=false) {
 const source=items.find(item=>item.id===sourceId);
 if (!source || sourceId===targetId || !items.some(item=>item.id===targetId)) return items;
 const next=items.filter(item=>item.id!==sourceId), index=next.findIndex(item=>item.id===targetId);
 next.splice(index+(after?1:0),0,source);
 return next;
}
