const get = id => document.getElementById(id);
const info = get('info'), watch = get('watch'), video = watch.querySelector('video');
function showDetails(builds) {
  get('heading').textContent = builds ? 'Build details' : 'Multiplayer setup';
  get('setup').hidden = builds;
  get('builds').hidden = !builds;
  info.showModal();
}
document.querySelectorAll('[data-setup]').forEach(el => el.onclick = () => showDetails(false));
get('details').onclick = () => showDetails(true);
get('trailer').onclick = e => {
  if (!watch.showModal || e.ctrlKey || e.metaKey || e.shiftKey) return;
  e.preventDefault();
  video.src = e.currentTarget.href;
  watch.showModal();
  video.play().catch(() => {});
};
watch.onclose = () => {
  video.pause();
  video.removeAttribute('src');
  video.load();
};
for (const dlg of [info, watch]) {
  dlg.querySelector('.close').onclick = () => dlg.close();
  dlg.onclick = e => {
    const rect = dlg.getBoundingClientRect();
    if (e.target === dlg && (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom)) dlg.close();
  };
}
