// Microsoft Store에 실제 공개된 뒤에만 Partner Center의 Store ID를 입력합니다.
// 비어 있으면 아래 버전의 GitHub Releases ZIP과 로컬 파일 확인을 제공합니다.
window.routeStudio = {
  storeId: "",
  version: "1.16.4",
  // 실행 파일의 버전이 같아도 ZIP이 바뀌면 새 태그와 해시를 사용합니다.
  revision: 2,
  bytes: 70151358,
  sha256: "1fe57e95a66139a20aaf97dd675ccf8b9a5c2647969230252debe1b84da453be",

  // 후원 계정이 준비되면 공개 HTTPS 주소를 입력하세요. 빈 값이면 후원 영역 전체가 숨겨집니다.
  donationUrl: ""
};
window.routeStudio.tag = "route-studio-v" + window.routeStudio.version +
  (window.routeStudio.revision > 1 ? "-r" + window.routeStudio.revision : "");
