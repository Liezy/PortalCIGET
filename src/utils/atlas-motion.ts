import gsap from 'gsap';
import ScrollTrigger from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export function animateAtlas(home: HTMLElement, scenes: readonly { place: string; credit: string }[]): () => void {
  const media = gsap.matchMedia(home);

  media.add('(prefers-reduced-motion: no-preference)', () => {
    const sections = [
      ['.atlas-editorial', '.editorial-copy > *'],
      ['.atlas-story', 'h2'],
      ['.atlas-projects', '.atlas-section-heading > *, .project-spread article'],
      ['.atlas-courses', '.course-layout > div:first-child, .course-entry'],
      ['.atlas-close', 'h2, .atlas-close-actions'],
    ] as const;

    for (const [selector, elements] of sections) {
      const section = home.querySelector<HTMLElement>(selector);
      if (!section) continue;
      const targets = section.querySelectorAll<HTMLElement>(elements);
      if (!targets.length) continue;
      gsap.from(targets, {
        y: 18,
        duration: .55,
        stagger: { amount: .27 },
        ease: 'power2.out',
        immediateRender: false,
        clearProps: 'transform',
        scrollTrigger: { trigger: section, start: 'top 88%', once: true },
      });
    }

    const closingContours = home.querySelector('.atlas-close > .terrain-contours');
    if (closingContours) {
      gsap.from(closingContours, {
        scale: .85,
        rotation: -10,
        ease: 'none',
        scrollTrigger: { trigger: closingContours.parentElement, start: 'top bottom', end: 'center center', scrub: true },
      });
    }

    gsap.fromTo('.editorial-image > div', { clipPath: 'inset(8% 0 14% 0)' }, {
      clipPath: 'inset(0% 0 0% 0)', ease: 'none',
      scrollTrigger: { trigger: '.atlas-editorial', start: 'top 92%', end: 'center 50%', scrub: true },
    });

    gsap.to('.editorial-image img', {
      yPercent: -8, ease: 'none',
      scrollTrigger: { trigger: '.atlas-editorial', start: 'top bottom', end: 'bottom top', scrub: true },
    });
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
