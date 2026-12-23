(() => {
  'use strict';
  const root = document.querySelector('.shop-stage');
  const photos = [...root.querySelectorAll('.shop-art img')];
  const pager = root.querySelector('.shop-pager');
  const [prev, next] = pager.querySelectorAll('button');
  const primary = root.querySelector('#hero-cta-primary');
  const secondary = root.querySelector('#hero-cta-secondary');
  const intro = root.querySelector('#hero-sub');
  const slides = [
    [intro.textContent, '/quote.html', 'Explore services', '#services'],
    ['Protect your truck bed with a textured Patriot Liner, sprayed in our Rockville shop.', '/quote.html?service=bedliner', 'View bedliners', '/services/bedliner.html'],
    ['Organize your van with shelving, ladder racks and partitions for your trade.', '/quote.html?audience=fleet', 'View van upfits', '/fleet.html#shelving-heading']
  ];
  let current = 0;
  function rotate(delta) {
    current = (current + delta + slides.length) % slides.length;
    const img = photos[current];
    if (!img.hasAttribute('src')) img.src = img.dataset.src;
    photos.forEach((photo, i) => { photo.hidden = i !== current; });
    const [description, quote, label, href] = slides[current];
    intro.textContent = description;
    primary.href = quote;
    secondary.textContent = label;
    secondary.href = href;
    pager.querySelectorAll('i').forEach((item, i) => item.classList.toggle('current', current === i));
    pager.querySelector('[aria-live]').textContent = (current+1) + ' of ' + slides.length + '. ' + description;
  }
  prev.addEventListener('click', () => rotate(-1));
  next.addEventListener('click', () => rotate(1));
  let touch;
  root.addEventListener('touchstart', e => {touch = e.touches.length === 1 ? e.touches[0] : null;}, {passive:true});
  root.addEventListener('touchend', e => {
    if (!touch) return;
    const end = e.changedTouches[0], dx = end.clientX - touch.clientX;
    if (Math.abs(dx) > 55 && Math.abs(dx) > 2*Math.abs(end.clientY - touch.clientY)) rotate(dx < 0 ? 1 : -1);
    touch = null;
  }, {passive:true});
  pager.hidden = false;

  const mobile = document.querySelector('.mobile-action-bar');
  if (mobile && 'IntersectionObserver' in window) {
    mobile.hidden = true;
    new IntersectionObserver(entries => { mobile.hidden = entries[0].isIntersecting; }).observe(root.querySelector('.shop-choices'));
  }

  // The star treatment is earned by the live score. Never seed a rating.
  function rating(data) {
    if (!data || !data.rating) return;
    const slot = document.getElementById('shop-rating');
    slot.textContent = data.rating === 5 ? '★★★★★' : data.rating.toFixed(1) + ' ★';
    slot.hidden = false;
  }
  rating(window.CU_REVIEWS);
  document.addEventListener('cu:reviews', e => rating(e.detail));
  const mount = document.getElementById('ti-home-mount');
  function liveReviews() {
    const script = document.createElement('script');
    script.src = 'https://cdn.trustindex.io/loader.js?4b0fb84780ce380f4576092cef2';
    script.async = true;
    script.onerror = () => script.remove();
    mount.appendChild(script);
    if (window.gtag) window.gtag('event','reviews_view',{placement:'home-lazy'});
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry], io) => {
      if (entry.isIntersecting) { io.disconnect(); liveReviews(); }
    }, {rootMargin:'240px'}).observe(mount.parentElement);
  } else liveReviews();

  // Start with local suggestions so no network round trip can block entry.
  const form = document.getElementById('shop-finder');
  const year = form.elements.year, make = form.elements.make, model = form.elements.model;
  const options = document.getElementById('vs-models');
  const results = document.getElementById('vs-results');
  const common = {
    Ford:['F-150','F-250 Super Duty','F-350 Super Duty','Ranger','Maverick','Transit','Transit Connect','E-Series','Bronco','Expedition','Explorer'],
    Chevrolet:['Silverado 1500','Silverado 2500HD','Silverado 3500HD','Colorado','Express','Tahoe','Suburban'],
    GMC:['Sierra 1500','Sierra 2500HD','Sierra 3500HD','Canyon','Savana','Yukon'],
    Ram:['1500','2500','3500','ProMaster','ProMaster City'],
    Toyota:['Tacoma','Tundra','4Runner','Sequoia'],Nissan:['Frontier','Titan','NV Cargo','NV200'],
    Jeep:['Gladiator','Wrangler','Grand Cherokee'],Honda:['Ridgeline','Pilot','Passport'],
    'Mercedes-Benz':['Sprinter Cargo','Sprinter Passenger','Sprinter Crew','Metris'],
    Rivian:['R1T','R1S'],Tesla:['Model 3','Model S','Model X','Model Y','Cybertruck']
  };
  const makes = 'Acura|Alfa Romeo|AM General|American Motors|Aston Martin|Audi|Bentley|BMW|Bugatti|Buick|Cadillac|Chrysler|Dodge|FIAT|Fisker|Freightliner|Genesis|Geo|Hummer|Hyundai|Infiniti|Isuzu|Jaguar|Kia|Land Rover|Lamborghini|Lexus|Lincoln|Lucid|Mazda|McLaren|Mercury|Maserati|MINI|Mitsubishi|Oldsmobile|Polestar|Pontiac|Porsche|Rolls-Royce|Saab|Saturn|Scion|Smart|Sterling|Subaru|Suzuki|Volkswagen|Volvo|Yugo'.split('|');
  for (let y = new Date().getFullYear()+1; y >= 1980; y--) year.add(new Option(y,y));
  for (const group of [Object.keys(common).sort(),makes.sort()]) {
    const opt = document.createElement('optgroup');
    opt.label = group === makes ? 'More makes' : 'Popular makes';
    for (const name of group) opt.append(new Option(name,name));
    make.append(opt);
  }
  let lookup;
  async function suggest() {
    lookup?.abort();
    const local = common[make.value] || [];
    options.replaceChildren(...local.map(name => new Option(name,name)));
    if (!year.value || !make.value) return;
    const controller = lookup = new AbortController();
    try {
      const endpoint = 'https://vpic.nhtsa.dot.gov/api/vehicles/GetModelsForMakeYear/make/' +
        encodeURIComponent(make.value) + '/modelyear/' + year.value + '?format=json';
      const response = await fetch(endpoint,{signal:controller.signal});
      if (!response.ok) return;
      const data = await response.json();
      if (controller.signal.aborted) return;
      const names = new Set([...local,...data.Results.map(row => row.Model_Name).filter(Boolean)]);
      options.replaceChildren(...[...names].map(name => new Option(name,name)));
    } catch { /* Suggestions are optional. Direct model entry is always available. */ }
  }
  year.addEventListener('change', suggest);
  make.addEventListener('change', () => { model.value = ''; suggest(); });
  form.addEventListener('input', () => results.hidden = true);
  form.addEventListener('reset', () => {
    results.hidden = true;
    lookup?.abort();
    options.replaceChildren();
    year.focus();
  });
  const services = {
    bedliner:'Spray-on bedliners',tonneau:'Tonneau covers',hitches:'Hitches & towing',
    'running-boards':'Running boards',toolboxes:'Toolboxes & storage','camper-shells':'Camper shells',
    undercoating:'Undercoating',suspension:'Suspension & lifts','window-tinting':'Window tinting',
    exterior:'Exterior accessories','ceramic-coating':'Ceramic coating & PPF','commercial-wraps':'Commercial wraps',
    lighting:'LED work lights',van:'Shelving & storage',racks:'Ladder racks','stealth-hitches':'Stealth hitches'
  };
  function choices(vehicle) {
    if (/transit|sprinter|promaster|express|\bnv\d*\b|savana|metris|econoline|e-series|cargo van/i.test(vehicle))
      return 'van racks commercial-wraps lighting hitches window-tinting undercoating';
    if (/f-?[1-5]50|silverado|sierra|ranger|tacoma|tundra|titan|frontier|ridgeline|maverick|canyon|colorado|gladiator|ram [1-5]500|r1t|pickup|truck/i.test(vehicle))
      return 'bedliner tonneau hitches running-boards toolboxes camper-shells undercoating suspension window-tinting ceramic-coating exterior';
    if (/expedition|tahoe|suburban|yukon|navigator|explorer|pilot|4runner|sequoia|highlander|armada|pathfinder|wrangler|cherokee|bronco|telluride|\bsuv\b/i.test(vehicle))
      return 'running-boards hitches ceramic-coating undercoating window-tinting exterior suspension';
    return 'ceramic-coating window-tinting hitches stealth-hitches undercoating';
  }
  form.addEventListener('submit', event => {
    event.preventDefault();
    const query = '?' + new URLSearchParams({year:year.value,make:make.value,model:model.value.trim()});
    const name = make.value + ' ' + model.value.trim();
    const heading = document.getElementById('vs-results-label');
    heading.textContent = 'Popular services for your ' + year.value + ' ' + name;
    const chips = document.getElementById('vs-chips');
    chips.replaceChildren();
    for (const key of choices(name).split(' ')) {
      const a = document.createElement('a');
      a.href = key === 'van' || key === 'racks' ? '/fleet.html' + query + (key === 'van' ? '#shelving-heading' : '#ladder-racks-heading') : '/services/' + key + '.html' + query;
      a.textContent = services[key];
      chips.append(a);
    }
    document.getElementById('vs-quote').href = '/quote.html' + query;
    results.hidden = false;
    heading.focus({preventScroll:true});
    results.scrollIntoView({block:'nearest'});
  });
})();
