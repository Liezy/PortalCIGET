import gsap from 'gsap';

export function animateOpening(home: HTMLElement): () => void {
  const opening = home.querySelector<HTMLElement>('.atlas-opening')!;
  const hero = opening.querySelector<HTMLElement>('.atlas-panorama')!;
  const stage = opening.querySelector<HTMLElement>('.panorama-stage')!;
  const layout = opening.querySelector<HTMLElement>('.panorama-layout')!;
  const intro = opening.querySelector<HTMLElement>('.panorama-intro')!;
  const editorial = opening.querySelector<HTMLElement>('.atlas-editorial')!;
  const heading = editorial.querySelector<HTMLElement>('h2')!;
  const frame = editorial.querySelector<HTMLElement>('.editorial-image > div')!;
  const sweep = opening.querySelector<SVGElement>('.atlas-opening-sweep svg')!;
  opening.classList.add('opening-enhanced');
  editorial.inert = true;
  let focusEditorial = false;

  function crop(): string {
    const source = stage.getBoundingClientRect();
    const destination = frame.getBoundingClientRect();
    return `inset(${destination.top - source.top}px ${source.right - destination.right}px ${source.bottom - destination.bottom}px ${destination.left - source.left}px round 5px)`;
  }

  const timeline = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: opening,
      start: 'top top',
      end: () => `+=${opening.offsetHeight - hero.offsetHeight}`,
      scrub: true,
      invalidateOnRefresh: true,
    },
  });
  timeline.eventCallback('onUpdate', () => {
    if (!opening.classList.contains('opening-enhanced')) return;
    const progress = timeline.progress();
    layout.inert = progress > .42;
    stage.inert = progress > .42;
    editorial.inert = progress < .64;
    if (focusEditorial && progress >= .94) {
      focusEditorial = false;
      heading.focus({ preventScroll: true });
    }
  });
  timeline.fromTo(stage, { clipPath: 'inset(0px 0px 0px 0px round 0px)' }, { clipPath: crop, duration: 1 }, 0)
    .to(hero, { '--opening-shade': 0, duration: .5 }, 0)
    .to(intro, { y: -60, x: -20, scale: .82, transformOrigin: 'left center', duration: .5 }, 0)
    .to(layout, { autoAlpha: 0, duration: .3 }, .05)
    .fromTo(sweep, { xPercent: -74, rotation: -24, scale: .7, autoAlpha: 0 }, {
      xPercent: 62, rotation: 16, scale: 1.4, autoAlpha: .8, duration: .78,
    }, .08)
    .to(sweep, { autoAlpha: 0, duration: .26 }, .74)
    .set(editorial, { visibility: 'visible' }, .64)
    .fromTo(editorial.querySelector('.editorial-copy'), { y: 38 }, { y: 0, duration: .34 }, .64);

  function explore(event: Event): void {
    const trigger = timeline.scrollTrigger;
    if (!trigger || !trigger.end) return;
    event.preventDefault();
    if (timeline.progress() >= .94) heading.focus({ preventScroll: true });
    else focusEditorial = true;
    window.scrollTo({ top: trigger.end, behavior: 'smooth' });
  }
  home.addEventListener('atlas-explore', explore);
  return () => {
    home.removeEventListener('atlas-explore', explore);
    opening.classList.remove('opening-enhanced');
    layout.inert = false;
    stage.inert = false;
    editorial.inert = false;
  };
}
