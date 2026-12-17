import './index.css';
import { init3D } from './three-scene.js';
import { worksData } from './works-data.js';
import { showcaseData } from './showcase-data.js';

// Eagerly import all processed brand logos as URLs
const brandLogos = import.meta.glob('/src/assets/brands/processed/*.webp', { eager: true, query: '?url', import: 'default' });

document.addEventListener('DOMContentLoaded', () => {
    // 1. Initialize the WebGL 3D Canvas Scene
    init3D();

    // 2. Entrance Reveal Animations via Intersection Observer
    const revealElements = document.querySelectorAll('.reveal');
    const revealObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('active');
            }
        });
    }, {
        threshold: 0.02,
        rootMargin: '0px 0px -50px 0px'
    });

    revealElements.forEach(element => {
        revealObserver.observe(element);
    });

    // 3. Multi-Page Smooth Scrolling for same-page hash anchors
    const allScrollLinks = document.querySelectorAll('a[href^="#"]');
    allScrollLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            const targetId = link.getAttribute('href');
            if (!targetId || targetId === '#') return;
            const targetElement = document.querySelector(targetId);
            if (!targetElement) return;

            e.preventDefault();

            // Close mobile drawer if open
            const drawer = document.querySelector('.mobile-drawer');
            const hamburger = document.querySelector('.hamburger');
            if (drawer && drawer.classList.contains('open')) {
                drawer.classList.remove('open');
                hamburger.classList.remove('active');
            }

            const headerOffset = 120;
            const elementPosition = targetElement.getBoundingClientRect().top;
            const offsetPosition = elementPosition + window.scrollY - headerOffset;

            window.scrollTo({
                top: offsetPosition,
                behavior: 'smooth'
            });
        });
    });

    // 3.5. FAQ Accordion Logic
    const faqItems = document.querySelectorAll('.faq-accordion-item');
    if (faqItems.length > 0) {
        faqItems.forEach(item => {
            const trigger = item.querySelector('.faq-question');
            if (!trigger) return;

            trigger.addEventListener('click', () => {
                const isOpen = item.classList.contains('open');
                faqItems.forEach(other => {
                    other.classList.remove('open');
                    const otherBtn = other.querySelector('.faq-question');
                    if (otherBtn) otherBtn.setAttribute('aria-expanded', 'false');
                });

                if (!isOpen) {
                    item.classList.add('open');
                    trigger.setAttribute('aria-expanded', 'true');
                }
            });
        });
    }

    // 4. Mobile Hamburger & Drawer Controls
    const hamburger = document.querySelector('.hamburger');
    const mobileDrawer = document.querySelector('.mobile-drawer');

    if (hamburger && mobileDrawer) {
        hamburger.addEventListener('click', () => {
            mobileDrawer.classList.toggle('open');
            hamburger.classList.toggle('active');
        });

        // Close drawer if clicking outside the nav capsule area
        document.addEventListener('click', (e) => {
            if (!hamburger.contains(e.target) && !mobileDrawer.contains(e.target)) {
                mobileDrawer.classList.remove('open');
                hamburger.classList.remove('active');
            }
        });
    }

    // 5. Capabilities Cards Horizontal Scroll Drag-to-Scroll
    const capSliderWrapper = document.querySelector('.capabilities-slider-wrapper');
    if (capSliderWrapper) {
        let isDown = false;
        let startX;
        let scrollLeft;

        capSliderWrapper.addEventListener('mousedown', (e) => {
            isDown = true;
            capSliderWrapper.classList.add('active-drag');
            startX = e.pageX - capSliderWrapper.offsetLeft;
            scrollLeft = capSliderWrapper.scrollLeft;
        });

        capSliderWrapper.addEventListener('mouseleave', () => {
            isDown = false;
            capSliderWrapper.classList.remove('active-drag');
        });

        capSliderWrapper.addEventListener('mouseup', () => {
            isDown = false;
            capSliderWrapper.classList.remove('active-drag');
        });

        capSliderWrapper.addEventListener('mousemove', (e) => {
            if (!isDown) return;
            e.preventDefault();
            const x = e.pageX - capSliderWrapper.offsetLeft;
            const walk = (x - startX) * 1.5; // scroll speed multiplier
            capSliderWrapper.scrollLeft = scrollLeft - walk;
        });
    }

    // 6. Testimonials Carousel Slider Logic
    const testimonialsTrack = document.querySelector('.testimonials-track');
    const testimonialsCards = document.querySelectorAll('.testimonial-card');
    const prevBtn = document.querySelector('.prev-btn');
    const nextBtn = document.querySelector('.next-btn');

    if (testimonialsTrack && testimonialsCards.length > 0 && prevBtn && nextBtn) {
        let slideIndex = 0;
        
        const getSlidesPerView = () => {
            return window.innerWidth > 1024 ? 2 : 1;
        };

        const updateSliderPosition = () => {
            const slidesPerView = getSlidesPerView();
            const cardWidth = testimonialsCards[0].offsetWidth;
            const gap = parseFloat(window.getComputedStyle(testimonialsTrack).gap) || 0;
            
            const maxIndex = testimonialsCards.length - slidesPerView;
            if (slideIndex > maxIndex) slideIndex = maxIndex;
            if (slideIndex < 0) slideIndex = 0;

            const translation = slideIndex * (cardWidth + gap);
            testimonialsTrack.style.transform = `translateX(-${translation}px)`;

            // Toggle button states
            prevBtn.style.opacity = slideIndex === 0 ? '0.3' : '1';
            prevBtn.style.pointerEvents = slideIndex === 0 ? 'none' : 'auto';
            nextBtn.style.opacity = slideIndex === maxIndex ? '0.3' : '1';
            nextBtn.style.pointerEvents = slideIndex === maxIndex ? 'none' : 'auto';
        };

        nextBtn.addEventListener('click', () => {
            const maxIndex = testimonialsCards.length - getSlidesPerView();
            if (slideIndex < maxIndex) {
                slideIndex++;
                updateSliderPosition();
            }
        });

        prevBtn.addEventListener('click', () => {
            if (slideIndex > 0) {
                slideIndex--;
                updateSliderPosition();
            }
        });

        // Re-align on resize
        window.addEventListener('resize', updateSliderPosition);
        
        // Initial setup
        setTimeout(updateSliderPosition, 100);
    }

    // 6.5. Simple Client Works Interactive Growth Graph (X: Month 1..N, Y: L1..Ln)
    const cwBrandButtons = document.getElementById('cw-brand-buttons');
    const cwChartCanvas = document.getElementById('cw-chart-canvas');
    const filterButtons = document.querySelectorAll('.filter-btn');

    if (cwBrandButtons && cwChartCanvas) {
        const cwBrandCount = document.getElementById('cw-brand-count');
        const cwBrandLogo = document.getElementById('cw-brand-logo');
        const cwBrandSector = document.getElementById('cw-brand-sector');
        const cwBrandName = document.getElementById('cw-brand-name');
        const cwBrandDesc = document.getElementById('cw-brand-desc');
        const cwStatMonths = document.getElementById('cw-stat-months');
        const cwStatLevel = document.getElementById('cw-stat-level');
        const cwBrandTags = document.getElementById('cw-brand-tags');
        const cwChartStage = document.getElementById('cw-chart-stage');
        const cwTooltip = document.getElementById('cw-chart-tooltip');
        const cwPrevBtn = document.getElementById('cw-prev-brand');
        const cwNextBtn = document.getElementById('cw-next-brand');

        let activeFilter = 'all';
        let filteredWorks = [...worksData];
        let activeBrandIdx = 0;

        const getLogoUrl = (logoName) => {
            if (!logoName) return null;
            let cleaned = logoName.substring(0, logoName.lastIndexOf('.'));
            cleaned = cleaned.replace(/[\s()#]/g, '_');
            cleaned = cleaned.replace(/_+/g, '_');
            cleaned = cleaned.replace(/^_+|_+$/g, '');
            const webpName = cleaned + '.webp';
            const path = `/src/assets/brands/processed/${webpName}`;
            return brandLogos[path] || null;
        };

        const formatLevel = (val) => {
            const num = Number(val);
            if (Number.isNaN(num)) return 'L1';
            return `L${Number.isInteger(num) ? num : num.toFixed(1)}`;
        };

        const renderGraph = (work) => {
            if (!work) return;
            const curve = Array.isArray(work.indexCurve) && work.indexCurve.length > 0
                ? work.indexCurve.map(Number)
                : [1, 2, 3, 4, 5];

            const monthCount = curve.length;
            const minLevel = 1;
            const maxLevel = Math.max(5, Math.ceil(Math.max(...curve)));
            const startLevel = curve[0];
            const endLevel = curve[monthCount - 1];
            const logoUrl = getLogoUrl(work.logo);

            // Update Brand Header Info
            if (cwBrandLogo) {
                cwBrandLogo.innerHTML = logoUrl
                    ? `<img src="${logoUrl}" alt="${work.title} Logo" />`
                    : `<span>${work.initials || work.title.slice(0, 2).toUpperCase()}</span>`;
            }
            if (cwBrandSector) cwBrandSector.textContent = work.sector || '';
            if (cwBrandName) cwBrandName.textContent = work.title || '';
            if (cwBrandDesc) cwBrandDesc.textContent = work.desc || '';
            if (cwStatMonths) cwStatMonths.textContent = `Month 1 → Month ${monthCount}`;
            if (cwStatLevel) cwStatLevel.textContent = `${formatLevel(startLevel)} → ${formatLevel(endLevel)}`;
            if (cwBrandTags) {
                cwBrandTags.innerHTML = (work.tags || []).map(tag => `<span>${tag}</span>`).join('');
            }

            // Build Crisp Responsive SVG Graph
            const isNarrow = window.innerWidth <= 640;
            const svgW = 860;
            const svgH = 340;
            const padLeft = 66;
            const padRight = 38;
            const padTop = 34;
            const padBottom = 56;
            const plotW = svgW - padLeft - padRight;
            const plotH = svgH - padTop - padBottom;

            const levelSpan = Math.max(1, maxLevel - minLevel);
            const getY = (lvl) => padTop + plotH - ((lvl - minLevel) / levelSpan) * plotH;
            const getX = (idx) => {
                if (monthCount === 1) return padLeft + plotW / 2;
                return padLeft + (idx / (monthCount - 1)) * plotW;
            };

            const coords = curve.map((lvl, idx) => ({
                x: getX(idx),
                y: getY(lvl),
                month: idx + 1,
                level: lvl
            }));

            // Horizontal Y-Axis Gridlines & Labels: L1, L2, L3, ... Ln
            let yGridSvg = '';
            for (let lvl = minLevel; lvl <= maxLevel; lvl++) {
                const y = getY(lvl);
                const isBase = lvl === minLevel;
                yGridSvg += `
                    <line x1="${padLeft}" y1="${y.toFixed(1)}" x2="${(svgW - padRight).toFixed(1)}" y2="${y.toFixed(1)}"
                        stroke="${isBase ? 'rgba(255,255,255,0.2)' : 'rgba(255,255,255,0.08)'}"
                        stroke-width="${isBase ? '1.3' : '1'}"
                        ${isBase ? '' : 'stroke-dasharray="4 5"'} />
                    <text x="${padLeft - 14}" y="${(y + 4).toFixed(1)}"
                        text-anchor="end" class="cw-axis-tick cw-y-tick">L${lvl}</text>
                `;
            }

            // Vertical X-Axis Ticks & Labels: Month 1, Month 2, ... Month N
            const useCompactX = monthCount >= 9 || (isNarrow && monthCount >= 7);
            let xGridSvg = '';
            coords.forEach((pt) => {
                const label = useCompactX ? `M${pt.month}` : `Month ${pt.month}`;
                xGridSvg += `
                    <line x1="${pt.x.toFixed(1)}" y1="${padTop}" x2="${pt.x.toFixed(1)}" y2="${(padTop + plotH).toFixed(1)}"
                        stroke="rgba(255,255,255,0.04)" stroke-width="1" />
                    <line x1="${pt.x.toFixed(1)}" y1="${(padTop + plotH).toFixed(1)}" x2="${pt.x.toFixed(1)}" y2="${(padTop + plotH + 6).toFixed(1)}"
                        stroke="rgba(255,255,255,0.22)" stroke-width="1.2" />
                    <text x="${pt.x.toFixed(1)}" y="${(padTop + plotH + 25).toFixed(1)}"
                        text-anchor="middle" class="cw-axis-tick cw-x-tick">${label}</text>
                `;
            });

            // Smooth curve path
            let linePath = `M ${coords[0].x.toFixed(1)} ${coords[0].y.toFixed(1)}`;
            for (let i = 0; i < coords.length - 1; i++) {
                const p0 = coords[i];
                const p1 = coords[i + 1];
                const cx = ((p0.x + p1.x) / 2).toFixed(1);
                linePath += ` C ${cx} ${p0.y.toFixed(1)}, ${cx} ${p1.y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
            }

            const first = coords[0];
            const last = coords[coords.length - 1];
            const baseY = (padTop + plotH).toFixed(1);
            const areaPath = `${linePath} L ${last.x.toFixed(1)} ${baseY} L ${first.x.toFixed(1)} ${baseY} Z`;

            // Data point nodes + value labels
            const pointsSvg = coords.map((pt, idx) => {
                const isLast = idx === coords.length - 1;
                const isFirst = idx === 0;
                const lvlStr = formatLevel(pt.level);
                return `
                    <g class="cw-point-group" data-idx="${idx}" tabindex="0" role="button"
                       aria-label="Month ${pt.month}: ${lvlStr}">
                        <line class="cw-point-guide" x1="${pt.x.toFixed(1)}" y1="${pt.y.toFixed(1)}" x2="${pt.x.toFixed(1)}" y2="${baseY}" />
                        <circle class="cw-point-hit" cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="16" fill="transparent" />
                        ${isLast ? `<circle class="cw-point-pulse" cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="11" />` : ''}
                        <circle class="cw-point-dot ${isLast ? 'is-last' : ''}" cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="${isLast ? 6.5 : 5}" />
                        <text class="cw-point-val ${isFirst || isLast ? 'is-pinned' : ''}" x="${pt.x.toFixed(1)}" y="${(pt.y - 13).toFixed(1)}" text-anchor="middle">${lvlStr}</text>
                    </g>
                `;
            }).join('');

            const uid = `cw-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

            cwChartCanvas.innerHTML = `
                <svg class="cw-graph-svg" viewBox="0 0 ${svgW} ${svgH}" role="img"
                     aria-label="${work.title} growth graph from Month 1 (${formatLevel(startLevel)}) to Month ${monthCount} (${formatLevel(endLevel)})">
                    <defs>
                        <linearGradient id="${uid}-stroke" x1="0" y1="0" x2="1" y2="0">
                            <stop offset="0%" stop-color="#00f2fe" />
                            <stop offset="100%" stop-color="#9ada00" />
                        </linearGradient>
                        <linearGradient id="${uid}-fill" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stop-color="#00f2fe" stop-opacity="0.30" />
                            <stop offset="65%" stop-color="#9ada00" stop-opacity="0.09" />
                            <stop offset="100%" stop-color="#9ada00" stop-opacity="0.00" />
                        </linearGradient>
                    </defs>

                    <!-- Y-Axis Vertical Line -->
                    <line x1="${padLeft}" y1="${padTop}" x2="${padLeft}" y2="${baseY}" stroke="rgba(255,255,255,0.2)" stroke-width="1.3" />

                    ${yGridSvg}
                    ${xGridSvg}

                    <!-- Axis Titles -->
                    <text x="18" y="${(padTop + plotH / 2).toFixed(1)}" text-anchor="middle"
                        transform="rotate(-90 18 ${(padTop + plotH / 2).toFixed(1)})"
                        class="cw-axis-title">INDEX (L1 – L${maxLevel})</text>
                    <text x="${(padLeft + plotW / 2).toFixed(1)}" y="${(svgH - 8).toFixed(1)}"
                        text-anchor="middle" class="cw-axis-title">TIMELINE (MONTH 1 – MONTH ${monthCount})</text>

                    <!-- Area & Animated Growth Line -->
                    <path d="${areaPath}" fill="url(#${uid}-fill)" class="cw-area-fill" />
                    <path d="${linePath}" fill="none" stroke="url(#${uid}-stroke)" stroke-width="3.5"
                        stroke-linecap="round" stroke-linejoin="round" class="cw-growth-line" pathLength="100" />

                    ${pointsSvg}
                </svg>
            `;

            if (cwTooltip) cwTooltip.classList.remove('visible');

            // Bind hover/focus/tap tooltip on each plotted month point
            const pointGroups = cwChartCanvas.querySelectorAll('.cw-point-group');
            const showPointTip = (group) => {
                if (!cwTooltip || !cwChartStage) return;
                const idx = Number(group.dataset.idx);
                const pt = coords[idx];
                if (!pt) return;

                pointGroups.forEach(g => g.classList.remove('is-hovered'));
                group.classList.add('is-hovered');

                const pctX = (pt.x / svgW) * 100;
                const pctY = (pt.y / svgH) * 100;
                cwTooltip.innerHTML = `
                    <span class="cw-tip-month">Month ${pt.month}</span>
                    <strong class="cw-tip-level">${formatLevel(pt.level)}</strong>
                `;
                cwTooltip.style.left = `${Math.max(10, Math.min(90, pctX))}%`;
                cwTooltip.style.top = `${Math.max(12, pctY)}%`;
                cwTooltip.classList.add('visible');
            };

            const hidePointTip = () => {
                pointGroups.forEach(g => g.classList.remove('is-hovered'));
                if (cwTooltip) cwTooltip.classList.remove('visible');
            };

            pointGroups.forEach(group => {
                group.addEventListener('mouseenter', () => showPointTip(group));
                group.addEventListener('focus', () => showPointTip(group));
                group.addEventListener('click', () => showPointTip(group));
                group.addEventListener('mouseleave', hidePointTip);
                group.addEventListener('blur', hidePointTip);
            });
        };

        const selectBrand = (index) => {
            if (!filteredWorks.length) return;
            activeBrandIdx = (index + filteredWorks.length) % filteredWorks.length;

            cwBrandButtons.querySelectorAll('.cw-brand-btn').forEach((btn, idx) => {
                const isActive = idx === activeBrandIdx;
                btn.classList.toggle('active', isActive);
                btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
            });

            renderGraph(filteredWorks[activeBrandIdx]);
        };

        const renderBrandButtons = () => {
            cwBrandButtons.innerHTML = '';
            if (cwBrandCount) {
                cwBrandCount.textContent = `${filteredWorks.length} ${filteredWorks.length === 1 ? 'Brand' : 'Brands'}`;
            }

            filteredWorks.forEach((work, idx) => {
                const logoUrl = getLogoUrl(work.logo);
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = `cw-brand-btn${idx === activeBrandIdx ? ' active' : ''}`;
                btn.setAttribute('role', 'tab');
                btn.setAttribute('aria-selected', idx === activeBrandIdx ? 'true' : 'false');
                btn.innerHTML = `
                    <span class="cw-btn-thumb">
                        ${logoUrl ? `<img src="${logoUrl}" alt="" loading="lazy" />` : `<span>${work.initials || work.title.slice(0, 2)}</span>`}
                    </span>
                    <span class="cw-btn-label">${work.title}</span>
                `;
                btn.addEventListener('click', () => selectBrand(idx));
                cwBrandButtons.appendChild(btn);
            });
        };

        const applyCategoryFilter = (category) => {
            activeFilter = category;
            filteredWorks = category === 'all'
                ? [...worksData]
                : worksData.filter(w => w.category === category);
            activeBrandIdx = 0;
            renderBrandButtons();
            if (filteredWorks.length > 0) {
                renderGraph(filteredWorks[0]);
            }
        };

        filterButtons.forEach(btn => {
            btn.addEventListener('click', () => {
                filterButtons.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                applyCategoryFilter(btn.dataset.filter);
            });
        });

        if (cwPrevBtn) cwPrevBtn.addEventListener('click', () => selectBrand(activeBrandIdx - 1));
        if (cwNextBtn) cwNextBtn.addEventListener('click', () => selectBrand(activeBrandIdx + 1));

        // Re-render axis label density smoothly on resize
        let cwResizeTimer;
        window.addEventListener('resize', () => {
            clearTimeout(cwResizeTimer);
            cwResizeTimer = setTimeout(() => {
                if (filteredWorks[activeBrandIdx]) {
                    renderGraph(filteredWorks[activeBrandIdx]);
                }
            }, 160);
        });

        applyCategoryFilter('all');
    }

    // 6.6. Director's Spotlight Interactive Work Showcase (Client Works Page)
    const directorStage = document.getElementById('director-stage');
    const directorDock = document.getElementById('director-dock');

    if (directorStage && directorDock) {
        const deviceEl = document.getElementById('director-device');
        const videoEl = document.getElementById('director-video');
        const platformBadgeEl = document.getElementById('director-platform-badge');
        const playToggleBtn = document.getElementById('director-play-toggle');
        const screenLogoEl = document.getElementById('director-screen-logo');
        const screenTitleEl = document.getElementById('director-screen-title');
        const screenSubEl = document.getElementById('director-screen-sub');
        const screenOpenEl = document.getElementById('director-screen-open');

        const idxEl = document.getElementById('director-idx');
        const totalEl = document.getElementById('director-total');
        const prevBtn = document.getElementById('director-prev');
        const nextBtn = document.getElementById('director-next');
        const brandLogoEl = document.getElementById('director-brand-logo');
        const industryTagEl = document.getElementById('director-industry-tag');
        const brandTitleEl = document.getElementById('director-brand-title');
        const captionEl = document.getElementById('director-caption');
        const tagsEl = document.getElementById('director-tags');
        const watchBtnEl = document.getElementById('director-watch-btn');
        const filterTabs = document.querySelectorAll('.director-tab');

        const resolveShowcaseLogo = (logoFile) => {
            if (!logoFile) return '';
            return brandLogos[`/src/assets/brands/processed/${logoFile}`] || '';
        };

        let activePlatform = 'all';
        let filteredItems = [...showcaseData];
        let activeIdx = 0;

        const updatePlayIcon = (isPlaying) => {
            if (!playToggleBtn) return;
            playToggleBtn.innerHTML = isPlaying ? '<i class="fas fa-pause"></i>' : '<i class="fas fa-play"></i>';
            playToggleBtn.setAttribute('aria-label', isPlaying ? 'Pause preview' : 'Play preview');
        };

        const renderSpotlight = (index, animate = true) => {
            if (!filteredItems.length) return;
            activeIdx = (index + filteredItems.length) % filteredItems.length;
            const item = filteredItems[activeIdx];
            const logoUrl = resolveShowcaseLogo(item.logoFile);
            const isYT = item.platform === 'youtube';

            const applyContent = () => {
                if (deviceEl) {
                    deviceEl.classList.toggle('device-mode-youtube', isYT);
                    deviceEl.classList.toggle('device-mode-reel', !isYT);
                }

                if (videoEl) {
                    if (videoEl.getAttribute('src') !== item.video) {
                        videoEl.setAttribute('src', item.video);
                        videoEl.load();
                    }
                    videoEl.play().then(() => updatePlayIcon(true)).catch(() => updatePlayIcon(false));
                }

                if (platformBadgeEl) {
                    platformBadgeEl.className = `director-platform-badge ${isYT ? 'is-youtube' : 'is-instagram'}`;
                    platformBadgeEl.innerHTML = isYT
                        ? '<i class="fab fa-youtube"></i> YouTube Channel'
                        : '<i class="fab fa-instagram"></i> Instagram Reel';
                }

                if (screenLogoEl) {
                    screenLogoEl.src = logoUrl;
                    screenLogoEl.alt = `${item.title} Logo`;
                }
                if (screenTitleEl) screenTitleEl.textContent = item.title;
                if (screenSubEl) screenSubEl.textContent = `${item.industry} · ${item.platformLabel}`;
                if (screenOpenEl) screenOpenEl.href = item.url;

                if (idxEl) idxEl.textContent = String(activeIdx + 1).padStart(2, '0');
                if (totalEl) totalEl.textContent = String(filteredItems.length).padStart(2, '0');

                if (brandLogoEl) {
                    brandLogoEl.src = logoUrl;
                    brandLogoEl.alt = `${item.title} Logo`;
                }
                if (industryTagEl) industryTagEl.textContent = `${item.industry} · ${item.platformLabel}`;
                if (brandTitleEl) brandTitleEl.textContent = item.title;
                if (captionEl) captionEl.textContent = item.caption;
                if (tagsEl) {
                    tagsEl.innerHTML = item.tags.map(t => `<span>${t}</span>`).join('');
                }
                if (watchBtnEl) {
                    watchBtnEl.href = item.url;
                    watchBtnEl.className = `btn btn-primary director-watch-btn ${isYT ? 'is-youtube' : 'is-instagram'}`;
                    watchBtnEl.innerHTML = isYT
                        ? '<i class="fab fa-youtube"></i> <span>Visit YouTube Channel</span>'
                        : '<i class="fab fa-instagram"></i> <span>Watch Reel on Instagram</span>';
                }

                directorDock.querySelectorAll('.director-dock-item').forEach((btn, idx) => {
                    const isActive = idx === activeIdx;
                    btn.classList.toggle('active', isActive);
                    btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
                });
            };

            if (animate) {
                directorStage.classList.add('is-switching');
                setTimeout(() => {
                    applyContent();
                    directorStage.classList.remove('is-switching');
                }, 150);
            } else {
                applyContent();
            }
        };

        const renderDock = () => {
            directorDock.innerHTML = '';
            filteredItems.forEach((item, idx) => {
                const logoUrl = resolveShowcaseLogo(item.logoFile);
                const isYT = item.platform === 'youtube';
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = `director-dock-item${idx === activeIdx ? ' active' : ''}`;
                btn.setAttribute('role', 'option');
                btn.setAttribute('aria-selected', idx === activeIdx ? 'true' : 'false');

                btn.innerHTML = `
                    <div class="director-dock-thumb">
                        <img src="${logoUrl}" alt="${item.title} Logo" loading="lazy" />
                        <span class="director-dock-plat ${isYT ? 'is-youtube' : 'is-instagram'}" aria-hidden="true">
                            <i class="fab ${isYT ? 'fa-youtube' : 'fa-instagram'}"></i>
                        </span>
                    </div>
                    <div class="director-dock-meta">
                        <strong>${item.title}</strong>
                        <span>${item.industry}</span>
                    </div>
                `;

                btn.addEventListener('click', () => {
                    renderSpotlight(idx, true);
                });

                directorDock.appendChild(btn);
            });
        };

        const setPlatformFilter = (platform) => {
            activePlatform = platform;
            filteredItems = platform === 'all'
                ? [...showcaseData]
                : showcaseData.filter(i => i.platform === platform);
            activeIdx = 0;
            renderDock();
            renderSpotlight(0, false);
        };

        filterTabs.forEach(tab => {
            tab.addEventListener('click', () => {
                filterTabs.forEach(t => {
                    t.classList.remove('active');
                    t.setAttribute('aria-selected', 'false');
                });
                tab.classList.add('active');
                tab.setAttribute('aria-selected', 'true');
                setPlatformFilter(tab.dataset.platform);
            });
        });

        if (prevBtn) prevBtn.addEventListener('click', () => renderSpotlight(activeIdx - 1, true));
        if (nextBtn) nextBtn.addEventListener('click', () => renderSpotlight(activeIdx + 1, true));

        if (playToggleBtn && videoEl) {
            playToggleBtn.addEventListener('click', () => {
                if (videoEl.paused) {
                    videoEl.play().then(() => updatePlayIcon(true)).catch(() => {});
                } else {
                    videoEl.pause();
                    updatePlayIcon(false);
                }
            });
        }

        directorStage.addEventListener('keydown', (e) => {
            if (e.key === 'ArrowRight') {
                e.preventDefault();
                renderSpotlight(activeIdx + 1, true);
            } else if (e.key === 'ArrowLeft') {
                e.preventDefault();
                renderSpotlight(activeIdx - 1, true);
            }
        });

        // Update filter counts dynamically
        const cAll = document.getElementById('director-count-all');
        const cIg = document.getElementById('director-count-ig');
        const cYt = document.getElementById('director-count-yt');
        if (cAll) cAll.textContent = showcaseData.length;
        if (cIg) cIg.textContent = showcaseData.filter(i => i.platform === 'instagram').length;
        if (cYt) cYt.textContent = showcaseData.filter(i => i.platform === 'youtube').length;

        setPlatformFilter('all');
    }

    // 6.8. Dynamic Brands Showcase Marquee Rendering
    const track1 = document.getElementById('marquee-track-1');
    const track2 = document.getElementById('marquee-track-2');
    
    if (track1 && track2) {
        const getAltText = (filePath) => {
            const filename = filePath.split('/').pop().split('.')[0];
            const decoded = decodeURIComponent(filename)
                .replace(/[\-_]/g, ' ')
                .replace(/\b\w/g, c => c.toUpperCase());
            return decoded;
        };

        const html = Object.entries(brandLogos).map(([path, url]) => {
            const alt = getAltText(path);
            return `<img src="${url}" alt="${alt}" />`;
        }).join('\n');
        
        track1.innerHTML = html;
        track2.innerHTML = html;
    }
});

// 7. Interactive Contact Form handler with FormSubmit API
document.addEventListener('DOMContentLoaded', () => {
    const contactForm = document.getElementById('contact-form');
    const successPanel = document.getElementById('form-success');
    
    if (contactForm && successPanel) {
        const submitBtn = contactForm.querySelector('button[type="submit"]');
        
        contactForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            // Visual feedback: Disable button and show loading state
            if (submitBtn) {
                submitBtn.disabled = true;
                submitBtn.innerHTML = 'Sending... <i class="fas fa-spinner fa-spin" style="margin-left: 8px;"></i>';
            }

            const formData = new FormData(contactForm);
            
            try {
                const response = await fetch('https://formsubmit.co/ajax/digiboostsolutions@gmail.com', {
                    method: 'POST',
                    headers: {
                        'Accept': 'application/json'
                    },
                    body: formData
                });
                
                if (response.ok) {
                    // Successful submission transition
                    contactForm.style.opacity = '0';
                    setTimeout(() => {
                        contactForm.style.display = 'none';
                        successPanel.classList.add('active');
                    }, 300);
                } else {
                    alert('Oops! There was a problem submitting your form. Please try again.');
                    if (submitBtn) {
                        submitBtn.disabled = false;
                        submitBtn.innerHTML = 'Submit Inquiry <i class="fas fa-paper-plane" style="margin-left: 8px;"></i>';
                    }
                }
            } catch (error) {
                console.error('Error submitting form:', error);
                alert('Connection error. Please check your internet and try again.');
                if (submitBtn) {
                    submitBtn.disabled = false;
                    submitBtn.innerHTML = 'Submit Inquiry <i class="fas fa-paper-plane" style="margin-left: 8px;"></i>';
                }
            }
        });
    }

    // Play video on hover for showcase cards
    const showcaseCards = document.querySelectorAll('.showcase-card');
    showcaseCards.forEach(card => {
        const video = card.querySelector('video');
        if (video) {
            card.addEventListener('mouseenter', () => {
                video.play().catch(e => console.log('Video playback paused/blocked:', e));
            });
            card.addEventListener('mouseleave', () => {
                video.pause();
            });
        }
    });

    // Interactive 3D tilt & cursor spotlight for Featured Clients cards
    const featuredCards = document.querySelectorAll('.featured-client-card');
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const supportsHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

    if (featuredCards.length > 0 && !prefersReducedMotion && supportsHover) {
        featuredCards.forEach(card => {
            card.addEventListener('mouseenter', () => {
                card.classList.add('is-tilting');
            });

            card.addEventListener('mousemove', (e) => {
                const rect = card.getBoundingClientRect();
                const x = e.clientX - rect.left;
                const y = e.clientY - rect.top;
                const px = x / rect.width;
                const py = y / rect.height;

                const rotateY = (px - 0.5) * 11;
                const rotateX = (0.5 - py) * 10;

                card.style.setProperty('--mx', `${x}px`);
                card.style.setProperty('--my', `${y}px`);
                card.style.setProperty('--rx', `${rotateX.toFixed(2)}deg`);
                card.style.setProperty('--ry', `${rotateY.toFixed(2)}deg`);
            });

            card.addEventListener('mouseleave', () => {
                card.classList.remove('is-tilting');
                card.style.setProperty('--rx', '0deg');
                card.style.setProperty('--ry', '0deg');
                card.style.setProperty('--mx', '50%');
                card.style.setProperty('--my', '25%');
            });
        });
    }

    // Sticky Vertical-to-Horizontal Scroll Showcase for "WHAT WE DO" on Homepage
    const hscrollSection = document.getElementById('home-services');
    const hscrollViewport = document.getElementById('hscroll-viewport');
    const hscrollTrack = document.getElementById('hscroll-track');
    const hscrollProgressFill = document.getElementById('hscroll-progress-fill');
    const hscrollCurrentEl = document.getElementById('hscroll-current');
    const hscrollTotalEl = document.getElementById('hscroll-total');

    if (hscrollSection && hscrollViewport && hscrollTrack) {
        const hscrollStage = hscrollSection.querySelector('.hscroll-sticky-stage');
        const serviceCards = Array.from(hscrollTrack.querySelectorAll('.hscroll-service-card'));
        const totalCards = serviceCards.length;

        if (hscrollTotalEl) {
            hscrollTotalEl.textContent = String(totalCards).padStart(2, '0');
        }

        let maxTranslate = 0;
        let rafPending = false;

        const updateHScrollMetrics = () => {
            if (!hscrollStage) return;
            const stageHeight = hscrollStage.offsetHeight;
            const viewportWidth = hscrollViewport.clientWidth;
            const trackWidth = hscrollTrack.scrollWidth;
            maxTranslate = Math.max(0, trackWidth - viewportWidth);

            // Give enough vertical runway so every card scrolls smoothly to the left before releasing
            const runwayDistance = Math.max(maxTranslate * 1.18, stageHeight * 0.75);
            hscrollSection.style.height = `${Math.ceil(stageHeight + runwayDistance)}px`;
            syncHScrollPosition();
        };

        const syncHScrollPosition = () => {
            rafPending = false;
            if (!hscrollStage) return;

            const rect = hscrollSection.getBoundingClientRect();
            const stickyTop = parseFloat(window.getComputedStyle(hscrollStage).top) || 24;
            const scrollable = Math.max(1, hscrollSection.offsetHeight - hscrollStage.offsetHeight);
            const rawProgress = Math.min(1, Math.max(0, (stickyTop - rect.top) / scrollable));

            // Brief dwell at start (first card) and end (last card) before scrolling out
            const dwell = 0.04;
            const progress = Math.min(1, Math.max(0, (rawProgress - dwell) / (1 - dwell * 2)));

            const translateX = progress * maxTranslate;
            hscrollTrack.style.transform = `translate3d(${-translateX.toFixed(2)}px, 0, 0)`;

            if (hscrollProgressFill) {
                hscrollProgressFill.style.width = `${(progress * 100).toFixed(2)}%`;
            }

            if (totalCards > 0) {
                const activeIndex = Math.min(totalCards - 1, Math.round(progress * (totalCards - 1)));
                if (hscrollCurrentEl) {
                    hscrollCurrentEl.textContent = String(activeIndex + 1).padStart(2, '0');
                }
                serviceCards.forEach((card, idx) => {
                    card.classList.toggle('is-focused', idx === activeIndex);
                });
            }
        };

        const requestHScrollSync = () => {
            if (!rafPending) {
                rafPending = true;
                window.requestAnimationFrame(syncHScrollPosition);
            }
        };

        // Cursor spotlight hover effect for service cards
        if (supportsHover && !prefersReducedMotion) {
            serviceCards.forEach(card => {
                card.addEventListener('mousemove', (e) => {
                    const rect = card.getBoundingClientRect();
                    card.style.setProperty('--mx', `${e.clientX - rect.left}px`);
                    card.style.setProperty('--my', `${e.clientY - rect.top}px`);
                });
            });
        }

        window.addEventListener('scroll', requestHScrollSync, { passive: true });
        window.addEventListener('resize', updateHScrollMetrics);
        window.addEventListener('orientationchange', () => setTimeout(updateHScrollMetrics, 200));
        window.addEventListener('load', updateHScrollMetrics);
        if (typeof ResizeObserver !== 'undefined') {
            const ro = new ResizeObserver(() => updateHScrollMetrics());
            ro.observe(hscrollViewport);
            ro.observe(hscrollTrack);
        }
        if (document.fonts && document.fonts.ready) {
            document.fonts.ready.then(updateHScrollMetrics);
        }

        updateHScrollMetrics();
    }

    // 7.5. Sticky Right-to-Left Horizontal Scroll & 3D Flip/Tilt for Team Crew Section (About Page)
    const teamSection = document.getElementById('team');
    const teamViewport = document.getElementById('team-hscroll-viewport');
    const teamTrack = document.getElementById('team-hscroll-track');
    const teamProgressFill = document.getElementById('team-progress-fill');
    const teamCurrentEl = document.getElementById('team-current');
    const teamTotalEl = document.getElementById('team-total');

    if (teamSection && teamViewport && teamTrack) {
        const teamStage = teamSection.querySelector('.team-sticky-stage');
        const crewCards = Array.from(teamTrack.querySelectorAll('.crew-card'));
        const totalCrew = crewCards.length;

        if (teamTotalEl) {
            teamTotalEl.textContent = String(totalCrew).padStart(2, '0');
        }

        let teamMaxTranslate = 0;
        let teamRafPending = false;

        const updateTeamMetrics = () => {
            if (!teamStage) return;
            const stageHeight = teamStage.offsetHeight;
            const viewportWidth = teamViewport.clientWidth;
            const trackWidth = teamTrack.scrollWidth;
            teamMaxTranslate = Math.max(0, trackWidth - viewportWidth);

            // Smooth vertical runway that flows all 19 crew cards right-to-left before releasing
            const runwayDistance = Math.max(teamMaxTranslate * 0.95, stageHeight * 1.1);
            teamSection.style.height = `${Math.ceil(stageHeight + runwayDistance)}px`;
            syncTeamScroll();
        };

        const syncTeamScroll = () => {
            teamRafPending = false;
            if (!teamStage) return;

            const rect = teamSection.getBoundingClientRect();
            const stickyTop = parseFloat(window.getComputedStyle(teamStage).top) || 24;
            const scrollable = Math.max(1, teamSection.offsetHeight - teamStage.offsetHeight);
            const rawProgress = Math.min(1, Math.max(0, (stickyTop - rect.top) / scrollable));

            // Brief readable dwell on first & last member
            const dwell = 0.03;
            const progress = Math.min(1, Math.max(0, (rawProgress - dwell) / (1 - dwell * 2)));

            const translateX = progress * teamMaxTranslate;
            teamTrack.style.transform = `translate3d(${-translateX.toFixed(2)}px, 0, 0)`;

            if (teamProgressFill) {
                teamProgressFill.style.width = `${(progress * 100).toFixed(2)}%`;
            }

            if (totalCrew > 0) {
                const activeIndex = Math.min(totalCrew - 1, Math.round(progress * (totalCrew - 1)));
                if (teamCurrentEl) {
                    teamCurrentEl.textContent = String(activeIndex + 1).padStart(2, '0');
                }
                crewCards.forEach((card, idx) => {
                    card.classList.toggle('is-focused', idx === activeIndex);
                });
            }
        };

        const requestTeamSync = () => {
            if (!teamRafPending) {
                teamRafPending = true;
                window.requestAnimationFrame(syncTeamScroll);
            }
        };

        // 3D Tap/Click Flip & Interactive Hover Tilt on every Crew Card
        crewCards.forEach(card => {
            const toggleFlip = () => {
                const flipped = card.classList.toggle('is-flipped');
                card.setAttribute('aria-pressed', flipped ? 'true' : 'false');
            };

            card.addEventListener('click', toggleFlip);
            card.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    toggleFlip();
                }
            });

            if (supportsHover && !prefersReducedMotion) {
                card.addEventListener('mouseenter', () => {
                    card.classList.add('is-tilting');
                });

                card.addEventListener('mousemove', (e) => {
                    if (card.classList.contains('is-flipped')) return;
                    const rect = card.getBoundingClientRect();
                    const px = (e.clientX - rect.left) / rect.width;
                    const py = (e.clientY - rect.top) / rect.height;
                    const rotateY = (px - 0.5) * 16;
                    const rotateX = (0.5 - py) * 14;
                    card.style.setProperty('--crew-rx', `${rotateX.toFixed(2)}deg`);
                    card.style.setProperty('--crew-ry', `${rotateY.toFixed(2)}deg`);
                });

                card.addEventListener('mouseleave', () => {
                    card.classList.remove('is-tilting');
                    card.style.setProperty('--crew-rx', '0deg');
                    card.style.setProperty('--crew-ry', '0deg');
                });
            }
        });

        window.addEventListener('scroll', requestTeamSync, { passive: true });
        window.addEventListener('resize', updateTeamMetrics);
        window.addEventListener('orientationchange', () => setTimeout(updateTeamMetrics, 200));
        window.addEventListener('load', updateTeamMetrics);
        if (typeof ResizeObserver !== 'undefined') {
            const teamRo = new ResizeObserver(() => updateTeamMetrics());
            teamRo.observe(teamViewport);
            teamRo.observe(teamTrack);
        }
        if (document.fonts && document.fonts.ready) {
            document.fonts.ready.then(updateTeamMetrics);
        }

        updateTeamMetrics();
    }

    // 7.8. Services Page — 3D Scroll Pop-Up Stacking Deck Choreography
    const svc3dDeck = document.getElementById('svc3d-deck');
    if (svc3dDeck) {
        const svcCards = Array.from(svc3dDeck.querySelectorAll('.svc3d-card'));
        const jumpPills = Array.from(document.querySelectorAll('.svc3d-jump-pill'));
        let svcRafPending = false;

        const updateSvc3dScroll = () => {
            svcRafPending = false;
            const vh = window.innerHeight || 800;
            let activeCardIdx = 0;

            svcCards.forEach((card, idx) => {
                const rect = card.getBoundingClientRect();
                const stickyTop = parseFloat(window.getComputedStyle(card).top) || 110;

                if (rect.top <= stickyTop + vh * 0.28) {
                    activeCardIdx = idx;
                }

                if (prefersReducedMotion) return;

                // 1. Pop-up 3D entrance as card rises from bottom toward its sticky slot
                const startY = vh * 0.98;
                const endY = stickyTop + 40;
                const enterRaw = (startY - rect.top) / Math.max(1, startY - endY);
                const enterProgress = Math.min(1, Math.max(0, enterRaw));
                const easedEnter = 1 - Math.pow(1 - enterProgress, 3);

                let scale = 0.88 + 0.12 * easedEnter;
                const rotateX = 16 * (1 - easedEnter);
                const translateY = 44 * (1 - easedEnter);
                const opacity = 0.45 + 0.55 * easedEnter;
                let dim = 1;

                // 2. Receding 3D stack depth as subsequent cards overlap this pinned card
                const nextCard = svcCards[idx + 1];
                if (nextCard) {
                    const nextRect = nextCard.getBoundingClientRect();
                    const nextStickyTop = parseFloat(window.getComputedStyle(nextCard).top) || (stickyTop + 18);
                    const overlapSpan = Math.max(220, vh * 0.65);
                    const stackProgress = Math.min(1, Math.max(0, (nextStickyTop + overlapSpan - nextRect.top) / overlapSpan));
                    const depthBehind = Math.max(0, activeCardIdx - idx);
                    const extraDepth = Math.min(2.5, depthBehind * 0.65);

                    scale = Math.max(0.84, scale - stackProgress * 0.055 - extraDepth * 0.02);
                    dim = Math.max(0.58, 1 - stackProgress * 0.18 - extraDepth * 0.08);
                }

                card.style.setProperty('--pop-scale', scale.toFixed(4));
                card.style.setProperty('--pop-rx', `${rotateX.toFixed(2)}deg`);
                card.style.setProperty('--pop-ty', `${translateY.toFixed(1)}px`);
                card.style.setProperty('--pop-opacity', opacity.toFixed(3));
                card.style.setProperty('--pop-dim', dim.toFixed(3));
            });

            jumpPills.forEach((pill, i) => {
                pill.classList.toggle('active', i === activeCardIdx);
            });
        };

        const requestSvc3dSync = () => {
            if (!svcRafPending) {
                svcRafPending = true;
                window.requestAnimationFrame(updateSvc3dScroll);
            }
        };

        // Subtle interactive 3D tilt + spotlight on hover
        if (supportsHover && !prefersReducedMotion) {
            svcCards.forEach(card => {
                card.addEventListener('mousemove', (e) => {
                    const rect = card.getBoundingClientRect();
                    const x = e.clientX - rect.left;
                    const y = e.clientY - rect.top;
                    const px = x / rect.width;
                    const py = y / rect.height;
                    card.style.setProperty('--mx', `${x}px`);
                    card.style.setProperty('--my', `${y}px`);
                    card.style.setProperty('--tilt-y', `${((px - 0.5) * 6).toFixed(2)}deg`);
                    card.style.setProperty('--tilt-x', `${((0.5 - py) * 5).toFixed(2)}deg`);
                });

                card.addEventListener('mouseleave', () => {
                    card.style.setProperty('--tilt-x', '0deg');
                    card.style.setProperty('--tilt-y', '0deg');
                });
            });
        }

        window.addEventListener('scroll', requestSvc3dSync, { passive: true });
        window.addEventListener('resize', requestSvc3dSync);
        updateSvc3dScroll();
    }

    // 8. Session-Scoped Floating Quick Contact Form Widget (above Call Us & WhatsApp on all pages)
    // Opens by default on every new session/device; once closed locally, stays minimized across
    // all page navigations until the user manually clicks "Have a Question?" or starts a new session.
    const floatingContainer = document.querySelector('.floating-container');
    if (floatingContainer && !floatingContainer.querySelector('.quick-contact-widget')) {
        const SESSION_KEY = 'digiboost_quick_contact_closed_session';
        const LEGACY_LOCAL_KEY = 'digiboost_quick_contact_minimized';

        // Clean up legacy permanent localStorage key so previous visitors get fresh session behavior
        try {
            window.localStorage.removeItem(LEGACY_LOCAL_KEY);
        } catch {
            // Ignore storage errors in restricted browsing modes
        }

        const isClosedInSession = () => {
            try {
                return window.sessionStorage.getItem(SESSION_KEY) === 'true';
            } catch {
                return false;
            }
        };

        const setClosedInSession = (closed) => {
            try {
                if (closed) {
                    window.sessionStorage.setItem(SESSION_KEY, 'true');
                } else {
                    window.sessionStorage.setItem(SESSION_KEY, 'false');
                }
            } catch {
                // Ignore storage errors in restricted browsing modes
            }
        };

        const widget = document.createElement('div');
        widget.className = `quick-contact-widget${isClosedInSession() ? ' is-minimized' : ''}`;
        widget.innerHTML = `
            <div class="quick-contact-card" role="region" aria-label="Quick Contact Form">
                <div class="quick-contact-header">
                    <div class="quick-contact-title-wrap">
                        <span class="quick-contact-status-dot" aria-hidden="true"></span>
                        <div>
                            <h4>Quick Contact</h4>
                            <span>Get a fast callback</span>
                        </div>
                    </div>
                    <button type="button" class="quick-contact-minimize" aria-label="Minimize quick contact form" title="Minimize">
                        <i class="fas fa-minus"></i>
                    </button>
                </div>
                <div class="quick-contact-body">
                    <form class="quick-contact-form" id="quick-contact-form">
                        <input type="hidden" name="_subject" value="New Inquiry from Digiboost Solutions Website!">
                        <input type="hidden" name="_template" value="table">
                        <input type="hidden" name="_captcha" value="false">
                        <input type="hidden" name="_next" value="">
                        <input type="text" name="name" required placeholder="Full Name" aria-label="Full Name">
                        <input type="email" name="email" required placeholder="Email Address" aria-label="Email Address">
                        <input type="tel" name="phone" required placeholder="Phone No" aria-label="Phone No">
                        <select name="service" aria-label="Service of Interest">
                            <option value="general" selected>General Inquiry</option>
                            <option value="smm-branding">Social Media Marketing &amp; Branding</option>
                            <option value="lead-gen">Performance Marketing &amp; Lead Generation</option>
                            <option value="tvc-ads">TV Commercials &amp; Video Production</option>
                            <option value="influencer-marketing">Influencer Marketing</option>
                            <option value="seo">SEO Optimization</option>
                            <option value="ai-video">AI Video Production</option>
                        </select>
                        <textarea name="message" required placeholder="Describe your project goals, timelines, or questions..." aria-label="Your Message"></textarea>
                        <button type="submit" class="quick-contact-submit">
                            Submit Inquiry <i class="fas fa-paper-plane"></i>
                        </button>
                    </form>
                    <div class="quick-contact-success" id="quick-contact-success">
                        <i class="fas fa-check-circle"></i>
                        <h5>Thank you!</h5>
                        <p>Your message has been sent successfully. Our digital specialist will get back to you shortly.</p>
                        <button type="button" class="quick-contact-again">Send Another</button>
                    </div>
                </div>
            </div>
            <button type="button" class="floating-btn quick-contact-restore" aria-label="Have a Question? Open quick contact form">
                <div class="icon-circle"><i class="fas fa-comment-dots"></i></div>
                <span class="btn-label">Have a Question?</span>
            </button>
        `;

        floatingContainer.prepend(widget);

        const minimizeBtn = widget.querySelector('.quick-contact-minimize');
        const restoreBtn = widget.querySelector('.quick-contact-restore');
        const qcForm = widget.querySelector('#quick-contact-form');
        const qcSuccess = widget.querySelector('#quick-contact-success');
        const qcAgainBtn = widget.querySelector('.quick-contact-again');

        const syncWidgetVisibility = () => {
            widget.classList.toggle('is-minimized', isClosedInSession());
        };

        // Only minimize when minimize/close button is explicitly clicked
        if (minimizeBtn) {
            minimizeBtn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                setClosedInSession(true);
                syncWidgetVisibility();
            });
        }

        // Reopen manually when user taps/clicks "Have a Question?"
        if (restoreBtn) {
            restoreBtn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                setClosedInSession(false);
                syncWidgetVisibility();
            });
        }

        // Keep state accurate on mobile/Safari Back-Forward cache (bfcache) restores
        window.addEventListener('pageshow', syncWidgetVisibility);

        // Submit Quick Contact form via FormSubmit AJAX
        if (qcForm && qcSuccess) {
            const submitBtn = qcForm.querySelector('.quick-contact-submit');

            qcForm.addEventListener('submit', async (e) => {
                e.preventDefault();

                if (submitBtn) {
                    submitBtn.disabled = true;
                    submitBtn.innerHTML = 'Sending... <i class="fas fa-spinner fa-spin"></i>';
                }

                try {
                    const response = await fetch('https://formsubmit.co/ajax/digiboostsolutions@gmail.com', {
                        method: 'POST',
                        headers: {
                            'Accept': 'application/json'
                        },
                        body: new FormData(qcForm)
                    });

                    if (response.ok) {
                        qcForm.style.display = 'none';
                        qcSuccess.classList.add('active');
                    } else {
                        alert('Oops! Could not send right now. Please try again or use WhatsApp.');
                        if (submitBtn) {
                            submitBtn.disabled = false;
                            submitBtn.innerHTML = 'Submit Inquiry <i class="fas fa-paper-plane"></i>';
                        }
                    }
                } catch (err) {
                    console.error('Quick contact submission error:', err);
                    alert('Connection error. Please check your internet and try again.');
                    if (submitBtn) {
                        submitBtn.disabled = false;
                        submitBtn.innerHTML = 'Submit Inquiry <i class="fas fa-paper-plane"></i>';
                    }
                }
            });

            if (qcAgainBtn) {
                qcAgainBtn.addEventListener('click', () => {
                    qcSuccess.classList.remove('active');
                    qcForm.reset();
                    qcForm.style.display = 'flex';
                    if (submitBtn) {
                        submitBtn.disabled = false;
                        submitBtn.innerHTML = 'Submit Inquiry <i class="fas fa-paper-plane"></i>';
                    }
                });
            }
        }
    }

    // 11. Auto-update Footer Copyright Year
    const currentYear = String(new Date().getFullYear());
    document.querySelectorAll('.footer-year').forEach((el) => {
        el.textContent = currentYear;
    });
});

window.resetFormState = () => {
    const contactForm = document.getElementById('contact-form');
    const successPanel = document.getElementById('form-success');
    
    if (contactForm && successPanel) {
        successPanel.classList.remove('active');
        setTimeout(() => {
            contactForm.reset();
            contactForm.style.display = 'block';
            setTimeout(() => {
                contactForm.style.opacity = '1';
                // Reset submit button text
                const submitBtn = contactForm.querySelector('button[type="submit"]');
                if (submitBtn) {
                    submitBtn.disabled = false;
                    submitBtn.innerHTML = 'Submit Inquiry <i class="fas fa-paper-plane" style="margin-left: 8px;"></i>';
                }
            }, 50);
        }, 300);
    }
};
