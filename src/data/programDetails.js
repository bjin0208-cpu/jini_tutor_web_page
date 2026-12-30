// Adapt older drafts without mutating them or discarding their original detail fields.
export function getDetailSections(item) {
  if (Array.isArray(item.detail?.sections)) return item.detail.sections;
  const detail=item.detail || {};
  return [['overview','프로그램 소개',detail.overview || item.description],['features','주요 기능',detail.features],['audience','추천 이용 대상',detail.audience],['usage','사용 방법',detail.usage],['pricing','이용 요금 및 라이선스',detail.pricing],['requirements','설치 환경 및 다운로드',detail.requirements],['faq','FAQ',detail.faq]].map(([id,title,text])=>({id:'legacy-'+id,title,visible:true,hideWhenEmpty:false,elements:[{id:'legacy-element-'+id,type:'text',text:text || '',placeholder:'준비 중입니다.'}]}));
}
