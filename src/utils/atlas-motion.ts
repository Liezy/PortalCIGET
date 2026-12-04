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
        y: () => Math.min(64, window.innerWidth * .09),
        duration: .9,
        stagger: { amount: .4 },
        ease: 'power3.out',
        immediateRender: false,
        clearProps: 'transform',
        scrollTrigger: { trigger: section, start: 'top 96%', once: true },
      });
    }

    for (const divider of home.querySelectorAll<HTMLElement>('.atlas-divider')) {
      gsap.fromTo(divider.firstElementChild, { xPercent: -21, rotation: -17, scale: .92 }, {
        xPercent: 22, rotation: 19, scale: 1.32, ease: 'none',
        scrollTrigger: { trigger: divider, start: 'top bottom', end: 'bottom top', scrub: .65 },
      });
    }

    for (const picture of home.querySelectorAll<HTMLElement>('.project-picture')) {
      gsap.fromTo(picture, { clipPath: 'inset(0 0 14% 0 round 1.25rem)' }, {
        clipPath: 'inset(0 0 0% 0 round 0rem)', ease: 'none',
        scrollTrigger: { trigger: picture, start: 'top bottom', end: 'top 55%', scrub: .45 },
      });
    }

    const closingContours = home.querySelector('.atlas-close > .terrain-contours');
    if (closingContours) {
      gsap.from(closingContours, {
        scale: .66,
        rotation: -27,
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

  media.add('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)', () => {
    const events = new AbortController();
    for (const frame of home.querySelectorAll<HTMLElement>('.project-picture, .editorial-image > div')) {
      const rotateX = gsap.quickTo(frame, 'rotationX', { duration: .45, ease: 'power3.out' });
      const rotateY = gsap.quickTo(frame, 'rotationY', { duration: .45, ease: 'power3.out' });
      gsap.set(frame, { transformPerspective: 900 });
      frame.addEventListener('pointermove', (event) => {
        if (event.pointerType !== 'mouse') return;
        const rect = frame.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width;
        const y = (event.clientY - rect.top) / rect.height;
        rotateX((.5 - y) * 12);
        rotateY((x - .5) * 15);
        frame.style.setProperty('--spot-x', `${x * 100}%`);
        frame.style.setProperty('--spot-y', `${y * 100}%`);
      }, { signal: events.signal });
      frame.addEventListener('pointerleave', () => { rotateX(0); rotateY(0); }, { signal: events.signal });
      frame.classList.add('atlas-reactive-image');
    }
    return () => {
      events.abort();
      home.querySelectorAll('.atlas-reactive-image').forEach((frame) => frame.classList.remove('atlas-reactive-image'));
    };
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
      timeline.fromTo(image, { scale: 1.22 }, { scale: 1, clipPath: 'inset(0% 0 0 0)', duration: .72 }, index + .58);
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
