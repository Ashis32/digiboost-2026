import './index.css';
import { init3D } from './three-scene.js';
import { worksData } from './works-data.js';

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

    // 6.5. Dynamic Portfolio Grid with Standardized Month 0 -> Month N Growth Scale Telemetry
    const portfolioGrid = document.getElementById('portfolio-grid');
    const filterButtons = document.querySelectorAll('.filter-btn');
    const lensButtons = document.querySelectorAll('.growth-lens-btn');
    const growthModal = document.getElementById('growth-modal');
    const growthModalContent = document.getElementById('growth-modal-content');
    const growthModalClose = document.getElementById('growth-modal-close');

    if (portfolioGrid && filterButtons.length > 0) {
        let activeFilter = 'all';
        let activeMetric = 'followers';

        const METRIC_META = {
            followers: { label: 'Followers', short: 'Followers', unit: '', icon: 'fa-users', color: '#00f2fe' },
            reach: { label: 'Monthly Reach', short: 'Reach', unit: '', icon: 'fa-chart-area', color: '#9ada00' },
            leads: { label: 'Monthly Leads', short: 'Leads', unit: '/mo', icon: 'fa-bullseye', color: '#c084fc' },
            engagement: { label: 'Engagement Rate', short: 'Eng.', unit: '%', icon: 'fa-bolt', color: '#00f2fe' }
        };

        const formatMetricValue = (val, metricKey) => {
            if (val === null || val === undefined || Number.isNaN(Number(val))) return '—';
            const num = Number(val);
            if (metricKey === 'engagement') return `${num.toFixed(1)}%`;
            if (num >= 1000000) return `${(num / 1000000).toFixed(num >= 10000000 ? 1 : 2).replace(/\.00$/, '')}M`;
            if (num >= 10000) return `${(num / 1000).toFixed(0)}K`;
            if (num >= 1000) return `${(num / 1000).toFixed(1).replace(/\.0$/, '')}K`;
            return num.toLocaleString();
        };

        const formatGrowthBadge = (m0, mN) => {
            if (!m0 || m0 <= 0) return mN > 0 ? `+${mN}` : '0%';
            const ratio = mN / m0;
            if (ratio >= 2.0) return `${ratio.toFixed(1)}×`;
            const pct = Math.round(((mN - m0) / m0) * 100);
            return `${pct >= 0 ? '+' : ''}${pct}%`;
        };

        const buildCurvePoints = (metricData, months = 6) => {
            if (Array.isArray(metricData.curve) && metricData.curve.length >= 2) {
                return metricData.curve.map(Number);
            }
            const steps = Math.max(4, Math.min(months, 12));
            const m0 = Number(metricData.m0) || 0;
            const mN = Number(metricData.mN) || m0;
            const pts = [];
            for (let i = 0; i <= steps; i++) {
                const t = i / steps;
                // Smooth compounding growth curve from Month 0 -> Month N
                const eased = Math.pow(t, 1.32);
                pts.push(m0 + (mN - m0) * eased);
            }
            return pts;
        };

        const buildGrowthSvg = (points, color, uid, width = 280, height = 74, showDots = false) => {
            const padX = 10;
            const padTop = 12;
            const padBottom = 10;
            const usableW = width - padX * 2;
            const usableH = height - padTop - padBottom;
            const minV = Math.min(...points) * 0.85;
            const maxV = Math.max(...points, minV + 1);
            const range = Math.max(0.0001, maxV - minV);

            const coords = points.map((v, i) => {
                const x = padX + (i / (points.length - 1)) * usableW;
                const y = padTop + usableH - ((v - minV) / range) * usableH;
                return { x, y };
            });

            // Smooth cubic bezier path through points
            let linePath = `M ${coords[0].x.toFixed(1)} ${coords[0].y.toFixed(1)}`;
            for (let i = 0; i < coords.length - 1; i++) {
                const p0 = coords[i];
                const p1 = coords[i + 1];
                const cx = ((p0.x + p1.x) / 2).toFixed(1);
                linePath += ` C ${cx} ${p0.y.toFixed(1)}, ${cx} ${p1.y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
            }

            const last = coords[coords.length - 1];
            const first = coords[0];
            const areaPath = `${linePath} L ${last.x.toFixed(1)} ${(height - padBottom).toFixed(1)} L ${first.x.toFixed(1)} ${(height - padBottom).toFixed(1)} Z`;

            const milestoneDots = showDots
                ? coords.map((c, idx) => `
                    <circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="${idx === coords.length - 1 ? 5 : 3.2}"
                        fill="${idx === coords.length - 1 ? color : '#071215'}" stroke="${color}" stroke-width="2" />
                  `).join('')
                : `
                    <circle cx="${first.x.toFixed(1)}" cy="${first.y.toFixed(1)}" r="3.2" fill="#071215" stroke="${color}" stroke-width="2" />
                    <circle cx="${last.x.toFixed(1)}" cy="${last.y.toFixed(1)}" r="7.5" fill="${color}" opacity="0.22" class="growth-end-pulse" />
                    <circle cx="${last.x.toFixed(1)}" cy="${last.y.toFixed(1)}" r="4.2" fill="${color}" />
                  `;

            return `
                <svg class="growth-spark-svg" viewBox="0 0 ${width} ${height}" preserveAspectRatio="none" aria-hidden="true">
                    <defs>
                        <linearGradient id="gfill-${uid}" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stop-color="${color}" stop-opacity="0.34" />
                            <stop offset="100%" stop-color="${color}" stop-opacity="0.01" />
                        </linearGradient>
                    </defs>
                    <line x1="${padX}" y1="${padTop}" x2="${width - padX}" y2="${padTop}" stroke="rgba(255,255,255,0.06)" stroke-dasharray="3 4" />
                    <line x1="${padX}" y1="${(height / 2).toFixed(1)}" x2="${width - padX}" y2="${(height / 2).toFixed(1)}" stroke="rgba(255,255,255,0.06)" stroke-dasharray="3 4" />
                    <line x1="${padX}" y1="${height - padBottom}" x2="${width - padX}" y2="${height - padBottom}" stroke="rgba(255,255,255,0.09)" />
                    <path d="${areaPath}" fill="url(#gfill-${uid})" />
                    <path d="${linePath}" fill="none" stroke="${color}" stroke-width="2.6" stroke-linecap="round" class="growth-spark-line" pathLength="100" />
                    ${milestoneDots}
                </svg>
            `;
        };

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

        const openGrowthModal = (work, initialMetric = activeMetric) => {
            if (!growthModal || !growthModalContent) return;
            const g = work.growth;
            const logoUrl = getLogoUrl(work.logo);

            const renderModalBody = (metricKey) => {
                const meta = METRIC_META[metricKey];
                const mData = g[metricKey];
                const pts = buildCurvePoints(mData, g.months);
                const badge = formatGrowthBadge(mData.m0, mData.mN);
                const svg = buildGrowthSvg(pts, meta.color, `modal-${metricKey}`, 560, 175, true);

                const paramRows = Object.keys(METRIC_META).map((key) => {
                    const pm = METRIC_META[key];
                    const d = g[key];
                    const m0Ratio = d.mN > 0 ? Math.max(8, Math.min(92, (d.m0 / d.mN) * 100)) : 20;
                    const delta = formatGrowthBadge(d.m0, d.mN);
                    return `
                        <button type="button" class="gm-param-card ${key === metricKey ? 'active' : ''}" data-modal-metric="${key}">
                            <div class="gm-param-top">
                                <span class="gm-param-label"><i class="fas ${pm.icon}"></i> ${pm.label}</span>
                                <span class="gm-param-delta">${delta}</span>
                            </div>
                            <div class="gm-scale-bars">
                                <div class="gm-bar-row">
                                    <span>M0</span>
                                    <div class="gm-bar-track"><div class="gm-bar-fill gm-bar-m0" style="width:${m0Ratio.toFixed(1)}%"></div></div>
                                    <strong>${formatMetricValue(d.m0, key)}</strong>
                                </div>
                                <div class="gm-bar-row">
                                    <span>M${g.months}</span>
                                    <div class="gm-bar-track"><div class="gm-bar-fill gm-bar-mn" style="width:100%; background:${pm.color};"></div></div>
                                    <strong>${formatMetricValue(d.mN, key)}</strong>
                                </div>
                            </div>
                        </button>
                    `;
                }).join('');

                const monthLabels = pts.map((_, i) => {
                    const mIdx = Math.round((i / (pts.length - 1)) * g.months);
                    return `<span>M${mIdx}</span>`;
                }).join('');

                growthModalContent.innerHTML = `
                    <div class="gm-header">
                        <div class="gm-brand-wrap">
                            <div class="gm-logo-box">
                                ${logoUrl ? `<img src="${logoUrl}" alt="${work.title} Logo" />` : `<span>${work.initials}</span>`}
                            </div>
                            <div>
                                <span class="gm-sector">${work.sector}</span>
                                <h3 id="growth-modal-title">${work.title}</h3>
                            </div>
                        </div>
                        <span class="gm-timeline-pill"><i class="fas fa-clock"></i> Month 0 &rarr; Month ${g.months}</span>
                    </div>

                    <p class="gm-desc">${work.desc}</p>

                    <div class="gm-hero-chart">
                        <div class="gm-chart-header">
                            <div>
                                <span class="gm-chart-kicker">${meta.label} Trajectory</span>
                                <div class="gm-chart-nums">
                                    <span class="gm-num-m0">M0: ${formatMetricValue(mData.m0, metricKey)}</span>
                                    <i class="fas fa-arrow-right"></i>
                                    <span class="gm-num-mn" style="color:${meta.color};">M${g.months}: ${formatMetricValue(mData.mN, metricKey)}</span>
                                </div>
                            </div>
                            <span class="gm-growth-pill" style="background:${meta.color};">${badge} Growth</span>
                        </div>
                        <div class="gm-svg-wrap">${svg}</div>
                        <div class="gm-axis-labels">${monthLabels}</div>
                    </div>

                    <div class="gm-params-grid">
                        ${paramRows}
                    </div>
                `;

                growthModalContent.querySelectorAll('.gm-param-card').forEach(btn => {
                    btn.addEventListener('click', () => renderModalBody(btn.dataset.modalMetric));
                });
            };

            renderModalBody(initialMetric);
            growthModal.classList.add('open');
            growthModal.setAttribute('aria-hidden', 'false');
            document.body.style.overflow = 'hidden';
        };

        const closeGrowthModal = () => {
            if (!growthModal) return;
            growthModal.classList.remove('open');
            growthModal.setAttribute('aria-hidden', 'true');
            document.body.style.overflow = '';
        };

        if (growthModal && growthModalClose) {
            growthModalClose.addEventListener('click', closeGrowthModal);
            growthModal.addEventListener('click', (e) => {
                if (e.target === growthModal) closeGrowthModal();
            });
            document.addEventListener('keydown', (e) => {
                if (e.key === 'Escape' && growthModal.classList.contains('open')) {
                    closeGrowthModal();
                }
            });
        }

        const renderWorks = (filterCategory = activeFilter, metricKey = activeMetric) => {
            portfolioGrid.innerHTML = '';

            const filteredWorks = filterCategory === 'all'
                ? worksData
                : worksData.filter(work => work.category === filterCategory);

            const meta = METRIC_META[metricKey] || METRIC_META.followers;

            filteredWorks.forEach((work, index) => {
                const g = work.growth;
                const mData = g[metricKey];
                const badge = formatGrowthBadge(mData.m0, mData.mN);
                const pts = buildCurvePoints(mData, g.months);
                const svg = buildGrowthSvg(pts, meta.color, `${metricKey}-${index}`, 280, 74, false);
                const logoUrl = getLogoUrl(work.logo);

                const miniParamsHTML = Object.keys(METRIC_META).map((key) => {
                    const pm = METRIC_META[key];
                    const d = g[key];
                    const m0Pct = d.mN > 0 ? Math.max(10, Math.min(88, (d.m0 / d.mN) * 100)) : 20;
                    return `
                        <div class="gt-mini-stat ${key === metricKey ? 'is-active' : ''}">
                            <div class="gt-mini-head">
                                <span>${pm.short}</span>
                                <strong>${formatGrowthBadge(d.m0, d.mN)}</strong>
                            </div>
                            <div class="gt-mini-vals">${formatMetricValue(d.m0, key)} &rarr; ${formatMetricValue(d.mN, key)}</div>
                            <div class="gt-mini-bar">
                                <span class="gt-mini-m0" style="width:${m0Pct.toFixed(0)}%"></span>
                                <span class="gt-mini-mn" style="background:${pm.color}"></span>
                            </div>
                        </div>
                    `;
                }).join('');

                const tagsHTML = work.tags.map(tag => `<span>${tag}</span>`).join('');

                const card = document.createElement('article');
                card.className = 'portfolio-card growth-telemetry-card fade-in';
                card.style.animationDelay = `${Math.min(index, 12) * 0.03}s`;

                card.innerHTML = `
                    <div class="gt-card-top">
                        <div class="gt-brand-identity">
                            <div class="gt-logo-badge project-${work.category}">
                                ${logoUrl ? `<img src="${logoUrl}" alt="${work.title} Logo" />` : `<span>${work.initials}</span>`}
                            </div>
                            <div class="gt-brand-titles">
                                <span class="project-category">${work.sector}</span>
                                <h3>${work.title}</h3>
                            </div>
                        </div>
                        <span class="gt-months-badge">M0 &rarr; M${g.months}</span>
                    </div>

                    <div class="gt-chart-panel">
                        <div class="gt-chart-meta">
                            <span class="gt-metric-name"><i class="fas ${meta.icon}" style="color:${meta.color}"></i> ${meta.label}</span>
                            <span class="gt-growth-chip" style="--chip-color:${meta.color}">${badge}</span>
                        </div>
                        <div class="gt-svg-stage">
                            ${svg}
                        </div>
                        <div class="gt-scale-readout">
                            <div class="gt-point">
                                <span class="gt-point-label">Month 0</span>
                                <strong class="gt-point-val">${formatMetricValue(mData.m0, metricKey)}</strong>
                            </div>
                            <div class="gt-scale-arrow"><i class="fas fa-arrow-trend-up" style="color:${meta.color}"></i></div>
                            <div class="gt-point gt-point-end">
                                <span class="gt-point-label">Month ${g.months}</span>
                                <strong class="gt-point-val" style="color:${meta.color}">${formatMetricValue(mData.mN, metricKey)}</strong>
                            </div>
                        </div>
                    </div>

                    <div class="gt-mini-grid">
                        ${miniParamsHTML}
                    </div>

                    <div class="gt-card-body">
                        <p>${work.desc}</p>
                        <div class="project-tech">
                            ${tagsHTML}
                        </div>
                        <button type="button" class="gt-inspect-btn">
                            <span>Full M0 &rarr; M${g.months} Scorecard</span>
                            <i class="fas fa-up-right-from-square"></i>
                        </button>
                    </div>
                `;

                card.querySelector('.gt-inspect-btn').addEventListener('click', () => openGrowthModal(work, activeMetric));
                portfolioGrid.appendChild(card);
            });
        };

        filterButtons.forEach(btn => {
            btn.addEventListener('click', () => {
                filterButtons.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                activeFilter = btn.dataset.filter;

                portfolioGrid.style.opacity = '0';
                setTimeout(() => {
                    renderWorks(activeFilter, activeMetric);
                    portfolioGrid.style.opacity = '1';
                }, 140);
            });
        });

        lensButtons.forEach(btn => {
            btn.addEventListener('click', () => {
                lensButtons.forEach(b => {
                    b.classList.remove('active');
                    b.setAttribute('aria-selected', 'false');
                });
                btn.classList.add('active');
                btn.setAttribute('aria-selected', 'true');
                activeMetric = btn.dataset.metric;
                renderWorks(activeFilter, activeMetric);
            });
        });

        renderWorks();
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
                const response = await fetch('https://formsubmit.co/ajax/support@digiboostsolutions.com', {
                    method: 'POST',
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

    // 8. Persistent Floating Quick Contact Form Widget (above Call Us & WhatsApp on all pages)
    const floatingContainer = document.querySelector('.floating-container');
    if (floatingContainer && !floatingContainer.querySelector('.quick-contact-widget')) {
        const STORAGE_KEY = 'digiboost_quick_contact_minimized';

        const getMinimizedState = () => {
            try {
                return window.localStorage.getItem(STORAGE_KEY) === 'true';
            } catch {
                return false;
            }
        };

        const setMinimizedState = (minimized) => {
            try {
                window.localStorage.setItem(STORAGE_KEY, minimized ? 'true' : 'false');
            } catch {
                // Ignore storage errors in restricted browsing modes
            }
        };

        const widget = document.createElement('div');
        widget.className = `quick-contact-widget${getMinimizedState() ? ' is-minimized' : ''}`;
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
                        <input type="hidden" name="_subject" value="Quick Contact Inquiry from Digiboost Website!">
                        <input type="hidden" name="_template" value="table">
                        <input type="hidden" name="_captcha" value="false">
                        <input type="text" name="name" required placeholder="Your Name" aria-label="Your Name">
                        <input type="text" name="contact" required placeholder="Phone or Email" aria-label="Phone or Email">
                        <textarea name="message" required placeholder="How can we help you grow?" aria-label="Your Message"></textarea>
                        <button type="submit" class="quick-contact-submit">
                            Send Message <i class="fas fa-paper-plane"></i>
                        </button>
                    </form>
                    <div class="quick-contact-success" id="quick-contact-success">
                        <i class="fas fa-check-circle"></i>
                        <h5>Message Sent!</h5>
                        <p>Thanks for reaching out. Our team will contact you shortly.</p>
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

        // Only minimize when minimize button is explicitly clicked
        if (minimizeBtn) {
            minimizeBtn.addEventListener('click', () => {
                widget.classList.add('is-minimized');
                setMinimizedState(true);
            });
        }

        // Allow user to reopen manually if desired
        if (restoreBtn) {
            restoreBtn.addEventListener('click', () => {
                widget.classList.remove('is-minimized');
                setMinimizedState(false);
            });
        }

        // Sync across tabs if minimized in another tab
        window.addEventListener('storage', (e) => {
            if (e.key === STORAGE_KEY) {
                widget.classList.toggle('is-minimized', e.newValue === 'true');
            }
        });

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
                    const response = await fetch('https://formsubmit.co/ajax/support@digiboostsolutions.com', {
                        method: 'POST',
                        body: new FormData(qcForm)
                    });

                    if (response.ok) {
                        qcForm.style.display = 'none';
                        qcSuccess.classList.add('active');
                    } else {
                        alert('Oops! Could not send right now. Please try again or use WhatsApp.');
                        if (submitBtn) {
                            submitBtn.disabled = false;
                            submitBtn.innerHTML = 'Send Message <i class="fas fa-paper-plane"></i>';
                        }
                    }
                } catch (err) {
                    console.error('Quick contact submission error:', err);
                    alert('Connection error. Please check your internet and try again.');
                    if (submitBtn) {
                        submitBtn.disabled = false;
                        submitBtn.innerHTML = 'Send Message <i class="fas fa-paper-plane"></i>';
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
                        submitBtn.innerHTML = 'Send Message <i class="fas fa-paper-plane"></i>';
                    }
                });
            }
        }
    }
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
