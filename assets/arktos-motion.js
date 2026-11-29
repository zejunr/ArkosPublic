// Local presentation enhancement. Content and navigation work independently of GSAP.
(() => {
  const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
  const wideLayout = window.matchMedia('(min-width: 960px)');

  document.querySelectorAll('[data-expertise-accordion]').forEach(accordion => {
    const panels = [...accordion.querySelectorAll('.expertise-panel')];
    const buttons = panels.map(panel => panel.querySelector('[data-expertise-toggle]'));
    let selected = 0;
    function selectPanel(index) {
      selected = index;
      panels.forEach((panel, panelIndex) => {
        const open = !wideLayout.matches || panelIndex === index;
        panel.classList.toggle('is-expanded', open);
        buttons[panelIndex].setAttribute('aria-expanded', String(open));
        panel.querySelector('.expertise-detail').hidden = !open;
      });
    }
    accordion.classList.add('accordion-ready');
    buttons.forEach((button, index) => {
      button.addEventListener('click', () => {
        if (wideLayout.matches) selectPanel(index);
        else {
          const open = button.getAttribute('aria-expanded') !== 'true';
          panels[index].classList.toggle('is-expanded', open);
          button.setAttribute('aria-expanded', String(open));
          panels[index].querySelector('.expertise-detail').hidden = !open;
        }
      });
      panels[index].addEventListener('mouseenter', () => {
        if (wideLayout.matches && !accordion.contains(document.activeElement)) selectPanel(index);
      });
    });
    wideLayout.addEventListener('change', () => selectPanel(selected));
    selectPanel(0);
  });

  document.querySelectorAll('[data-case-carousel]').forEach(carousel => {
    const controls = carousel.querySelector('[data-case-controls]');
    const tabs = [...carousel.querySelectorAll('[data-case-tab]')];
    const panels = [...carousel.querySelectorAll('[data-case-panel]')];
    const image = carousel.querySelector('[data-case-image-target]');
    if (!tabs.length || tabs.length !== panels.length) return;
    function selectCase(index, focus = false) {
      tabs.forEach((tab, tabIndex) => {
        const selected = tabIndex === index;
        tab.setAttribute('aria-selected', String(selected));
        tab.tabIndex = selected ? 0 : -1;
        panels[tabIndex].hidden = !selected;
      });
      if (focus) tabs[index].focus();
      if (image && panels[index].dataset) {
        const path = panels[index].dataset.caseImage;
        image.hidden = !path;
        if (path) {
          image.src = path;
          image.alt = panels[index].dataset.caseImageAlt || '';
        } else {
          image.removeAttribute('src');
          image.alt = '';
        }
      }
      if (window.gsap && !motionPreference.matches) {
        window.gsap.killTweensOf(panels);
        window.gsap.fromTo(panels[index], {opacity:0, y:12}, {opacity:1, y:0, duration:0.4, clearProps:'opacity,transform'});
      }
    }
    panels.forEach((panel,index) => {
      panel.setAttribute('role','tabpanel');
      panel.setAttribute('aria-labelledby', tabs[index].id);
    });
    tabs.forEach((tab,index) => {
      tab.addEventListener('click', () => selectCase(index));
      tab.addEventListener('keydown', event => {
        const next = event.key === 'ArrowRight' ? (index + 1) % tabs.length
          : event.key === 'ArrowLeft' ? (index + tabs.length - 1) % tabs.length
          : event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : null;
        if (next === null) return;
        event.preventDefault();
        selectCase(next, true);
      });
    });
    controls.hidden = false;
    carousel.classList.add('carousel-ready');
    selectCase(0);
  });

  if (!window.gsap || !window.ScrollTrigger) return;
  const { gsap, ScrollTrigger } = window;
  gsap.registerPlugin(ScrollTrigger);
  const media = gsap.matchMedia();
  media.add({animate:'(prefers-reduced-motion: no-preference)', desktop:'(min-width: 1024px)'}, ({conditions}) => {
    if (!conditions.animate) return;
    let context;
    function updateView() {
      context?.revert();
      const view = document.querySelector('[data-page]:not([hidden])');
      if (!view) return;
      context = gsap.context(() => {
        view.querySelectorAll('.hero-background, .case-study-art').forEach(image => {
          const section = image.closest('section');
          gsap.timeline({scrollTrigger:{trigger:section, start:'top bottom', end:'bottom top', scrub:0.8}})
            .fromTo(image, {scale:0.8, opacity:0.8}, {scale:1, opacity:1, duration:1, ease:'none'})
            .to(image, {scale:1.025, opacity:0.2, duration:1, ease:'none'});
        });
        const solutionSection = view.querySelector('.solutions-section');
        const solutionHeading = solutionSection?.querySelector('.section-heading');
        if (conditions.desktop && solutionHeading) {
          ScrollTrigger.create({trigger:solutionHeading, endTrigger:solutionSection,
            start:() => `top top+=${Math.ceil(document.querySelector('.site-header').getBoundingClientRect().height) + 32}`,
            end:'bottom bottom-=48', pin:solutionHeading, pinSpacing:false, invalidateOnRefresh:true});
        }
      }, view);
      ScrollTrigger.refresh();
    }
    updateView();
    document.addEventListener('pagechange', updateView);
    return () => {
      document.removeEventListener('pagechange',updateView);
      context?.revert();
    };
  });
  document.fonts?.ready.then(() => ScrollTrigger.refresh());
})();
