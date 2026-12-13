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

    // 6.5. Dynamic Portfolio Grid rendering and filtering
    const portfolioGrid = document.getElementById('portfolio-grid');
    const filterButtons = document.querySelectorAll('.filter-btn');

    if (portfolioGrid && filterButtons.length > 0) {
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

        const renderWorks = (filterCategory = 'all') => {
            portfolioGrid.innerHTML = '';
            
            const filteredWorks = filterCategory === 'all' 
                ? worksData 
                : worksData.filter(work => work.category === filterCategory);

            filteredWorks.forEach((work, index) => {
                const card = document.createElement('div');
                card.className = 'portfolio-card fade-in';
                card.style.animationDelay = `${index * 0.03}s`;

                const tagsHTML = work.tags.map(tag => `<span>${tag}</span>`).join('');
                
                const logoUrl = getLogoUrl(work.logo);
                const thumbnailHTML = logoUrl
                    ? `<div class="project-thumbnail project-${work.category} has-logo">
                           <img src="${logoUrl}" alt="${work.title} Logo" class="project-logo-img" />
                       </div>`
                    : `<div class="project-thumbnail project-${work.category}">
                           ${work.initials}
                       </div>`;

                card.innerHTML = `
                    <div class="portfolio-image-wrapper">
                        ${thumbnailHTML}
                    </div>
                    <div class="portfolio-info">
                        <span class="project-category">${work.sector}</span>
                        <h3>${work.title}</h3>
                        <p>${work.desc}</p>
                        <div class="project-tech">
                            ${tagsHTML}
                        </div>
                    </div>
                `;

                portfolioGrid.appendChild(card);
            });
        };

        filterButtons.forEach(btn => {
            btn.addEventListener('click', () => {
                filterButtons.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');

                portfolioGrid.style.opacity = '0';
                setTimeout(() => {
                    renderWorks(btn.dataset.filter);
                    portfolioGrid.style.opacity = '1';
                }, 150);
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
