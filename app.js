const menu = document.querySelector('.menu');
const nav = document.querySelector('#nav');
function setMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  menu.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
}
menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') !== 'true'));
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) setMenu(false);
});
document.addEventListener('focusin', event => {
  if (!nav.contains(event.target) && event.target !== menu) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    setMenu(false);
    menu.focus();
  }
});
matchMedia('(max-width: 820px)').addEventListener('change', () => setMenu(false));

const ticker = document.querySelector('.ticker');
const track = ticker.querySelector('.ticker-track');
const pauseButton = ticker.querySelector('button');
track.append(track.firstElementChild.cloneNode(true));
pauseButton.hidden = false;
pauseButton.addEventListener('click', () => {
  const paused = ticker.classList.toggle('paused');
  pauseButton.setAttribute('aria-label', paused ? '흐르는 문구 재생' : '흐르는 문구 일시 정지');
  pauseButton.querySelector('path').setAttribute('d', paused ? 'M7 4l12 8-12 8z' : 'M8 5v14M16 5v14');
});

const cityDialog = document.querySelector('#city-detail');
document.querySelector('[aria-controls="city-detail"]').addEventListener('click', () => {
  cityDialog.showModal();
});

cityDialog.addEventListener('click', event => {
  if (event.target !== cityDialog) return;
  const box = cityDialog.getBoundingClientRect();
  if (event.clientX < box.left || event.clientX > box.right ||
      event.clientY < box.top || event.clientY > box.bottom) {
    cityDialog.close();
  }
});

const email = document.querySelector('.address a');
const statusMessage = document.querySelector('.address [role="status"]');
let messageTimer;
document.querySelector('.copy').addEventListener('click', async () => {
  clearTimeout(messageTimer);
  try {
    await navigator.clipboard.writeText(email.textContent);
    statusMessage.textContent = '이메일 주소를 복사했습니다.';
  } catch {
    const range = document.createRange();
    range.selectNodeContents(email);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    statusMessage.textContent = '선택한 이메일 주소를 직접 복사해 주세요.';
  }
  messageTimer = setTimeout(() => { statusMessage.textContent = ''; }, 4000);
});

document.querySelector('#year').textContent = new Date().getFullYear();
