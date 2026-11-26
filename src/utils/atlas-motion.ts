import gsap from 'gsap';
import ScrollTrigger from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export function animateAtlas(home: HTMLElement, scenes: readonly { place: string; credit: string }[]): () => void {
  const media = gsap.matchMedia(home);

  media.add('(prefers-reduced-motion: no-preference)', () => {
    const hero = home.querySelector<HTMLElement>('.atlas-hero')!;
    const terrain = hero.querySelector('.hero-terrain')!;

    gsap.to('.hero-photo img', {
      yPercent: 12, ease: 'none',
      scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true },
    });

    gsap.fromTo('.editorial-image > div', { clipPath: 'inset(8% 0 14% 0)' }, {
      clipPath: 'inset(0% 0 0% 0)', ease: 'none',
      scrollTrigger: { trigger: '.atlas-editorial', start: 'top 92%', end: 'center 50%', scrub: true },
    });

    gsap.to('.editorial-image img', {
      yPercent: -8, ease: 'none',
      scrollTrigger: { trigger: '.atlas-editorial', start: 'top bottom', end: 'bottom top', scrub: true },
    });

    let removePointer = () => {};
    if (matchMedia('(pointer: fine)').matches) {
      const moveX = gsap.quickTo(terrain, 'x', { duration: .65, ease: 'power3' });
      const moveY = gsap.quickTo(terrain, 'y', { duration: .65, ease: 'power3' });
      const move = (event: PointerEvent) => {
        const bounds = hero.getBoundingClientRect();
        moveX(((event.clientX - bounds.left) / bounds.width - .5) * 33);
        moveY(((event.clientY - bounds.top) / bounds.height - .5) * 24);
      };
      const reset = () => { moveX(0); moveY(0); };
      hero.addEventListener('pointermove', move);
      hero.addEventListener('pointerleave', reset);
      removePointer = () => {
        hero.removeEventListener('pointermove', move);
        hero.removeEventListener('pointerleave', reset);
      };
    }
    return removePointer;
  });

  media.add('(min-width: 52rem) and (prefers-reduced-motion: no-preference)', () => {
    const story = home.querySelector<HTMLElement>('.atlas-story')!;
    const images = [...story.querySelectorAll<HTMLElement>('.story-image')];
    const chapters = [...story.querySelectorAll<HTMLElement>('.story-chapter')];
    const label = story.querySelector<HTMLElement>('[data-story-label]')!;
    const credit = story.querySelector<HTMLElement>('[data-story-credit]')!;
    story.classList.add('story-enhanced');

    gsap.set(images.slice(1), { clipPath: 'inset(100% 0 0 0)' });
    const timeline = gsap.timeline({
      scrollTrigger: { trigger: '.story-layout', start: 'top 18%', end: 'bottom 75%', scrub: true, invalidateOnRefresh: true },
      defaults: { ease: 'none' },
    });
    images.slice(1).forEach((image, index) => {
      timeline.fromTo(image, { scale: 1.13 }, { scale: 1, clipPath: 'inset(0% 0 0 0)', duration: .56 }, index + .58);
    });
    timeline.to('.story-progress span', { scaleX: 1, duration: 3 }, 0);
    timeline.to('.story-frame .terrain-contours', { rotate: 14, scale: 1.18, duration: 3 }, 0);
    let current = 0;
    timeline.eventCallback('onUpdate', () => {
      const time = timeline.time();
      const active = time < .86 ? 0 : time < 1.86 ? 1 : 2;
      if (active === current) return;
      current = active;
      label.textContent = scenes[active].place;
      credit.textContent = scenes[active].credit;
      chapters.forEach((chapter, index) => chapter.classList.toggle('is-current', index === active));
    });
    chapters[0].classList.add('is-current');
    return () => {
      story.classList.remove('story-enhanced');
      chapters.forEach((chapter) => chapter.classList.remove('is-current'));
      label.textContent = scenes[0].place;
      credit.textContent = scenes[0].credit;
    };
  });

  media.add('(max-width: 51.99rem) and (prefers-reduced-motion: no-preference)', () => {
    for (const image of home.querySelectorAll('.story-fallback img')) {
      gsap.fromTo(image, { clipPath: 'inset(8% 0 12% 0)' }, {
        clipPath: 'inset(0% 0 0% 0)', ease: 'none',
        scrollTrigger: { trigger: image, start: 'top 96%', end: 'center 65%', scrub: true },
      });
    }
  });
  return () => media.revert();
}
