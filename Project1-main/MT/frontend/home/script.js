document.addEventListener('DOMContentLoaded', () => {

    const navbar = document.getElementById('navbar');
    window.addEventListener('scroll', () => {
        navbar.classList.toggle('scrolled', window.scrollY > 50);
    });

    const navToggle = document.getElementById('navToggle');
    const navMenu = document.getElementById('navMenu');

    navToggle.addEventListener('click', () => {
        navMenu.classList.toggle('active');
    });

    document.querySelectorAll('.nav-link').forEach(link => {
        link.addEventListener('click', () => navMenu.classList.remove('active'));
    });

    const typedElement = document.getElementById('heroTyped');
    const words = ['Adventure', 'Match', 'Flight', 'Concert', 'Experience'];
    let wordIndex = 0;
    let charIndex = 0;
    let isDeleting = false;

    function typeEffect() {
        const currentWord = words[wordIndex];

        if (isDeleting) {
            typedElement.textContent = currentWord.substring(0, charIndex - 1);
            charIndex--;
        } else {
            typedElement.textContent = currentWord.substring(0, charIndex + 1);
            charIndex++;
        }

        let speed = isDeleting ? 50 : 100;

        if (!isDeleting && charIndex === currentWord.length) {
            speed = 2000;
            isDeleting = true;
        } else if (isDeleting && charIndex === 0) {
            isDeleting = false;
            wordIndex = (wordIndex + 1) % words.length;
            speed = 300;
        }

        setTimeout(typeEffect, speed);
    }

    typeEffect();

    function animateCounters() {
        document.querySelectorAll('.stat-value').forEach(counter => {
            const target = parseInt(counter.getAttribute('data-count'));
            const duration = 2000;
            const start = 0;
            const startTime = performance.now();

            function updateCounter(currentTime) {
                const elapsed = currentTime - startTime;
                const progress = Math.min(elapsed / duration, 1);
                const eased = 1 - Math.pow(1 - progress, 3);
                counter.textContent = Math.floor(start + (target - start) * eased);

                if (progress < 1) {
                    requestAnimationFrame(updateCounter);
                } else {
                    counter.textContent = target;
                }
            }

            requestAnimationFrame(updateCounter);
        });
    }

    const heroObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                animateCounters();
                heroObserver.disconnect();
            }
        });
    }, { threshold: 0.5 });

    const heroStats = document.querySelector('.hero-stats');
    if (heroStats) heroObserver.observe(heroStats);

    async function loadFeaturedEvents() {
        const grid = document.getElementById('featuredGrid');
        if (!grid) return;

        // FIX: Use URL constructor for reliable path resolution from any subdirectory
        const bookingApiUrl = new URL('../../backend/booking.php', window.location.href).href;

        try {
            const response = await fetch(bookingApiUrl + '?action=featured');
            const data = await response.json();

            if (data.success && data.events.length > 0) {
                renderFeaturedEvents(data.events);
                return;
            }
        } catch (error) {
            console.warn('Using mock featured events');
        }

        renderFeaturedEvents(getMockFeaturedEvents());
    }

    function renderFeaturedEvents(events) {
        const grid = document.getElementById('featuredGrid');
        grid.innerHTML = '';

        events.slice(0, 6).forEach((event, index) => {
            const typeClass = event.type === 'football' ? 'football' : event.type === 'flight' ? 'flight' : 'concert';
            const bgClass = `${typeClass}-bg`;
            const badgeClass = `badge-${typeClass}`;
            const icon = event.type === 'football' ? 'fa-futbol' : event.type === 'flight' ? 'fa-plane' : 'fa-music';

            const date = new Date(event.event_date);
            const dateStr = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
            const timeStr = date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

            const card = document.createElement('div');
            card.className = 'event-card';
            card.style.animationDelay = `${index * 0.1}s`;
            card.innerHTML = `
                <div class="event-image ${bgClass}">
                    <i class="fas ${icon}"></i>
                    <span class="event-type-badge ${badgeClass}">${event.type}</span>
                    <span class="event-price-tag">$${parseFloat(event.price).toFixed(0)}</span>
                </div>
                <div class="event-body">
                    <h3>${event.title}</h3>
                    <div class="event-meta">
                        <span><i class="fas fa-calendar"></i> ${dateStr} at ${timeStr}</span>
                        <span><i class="fas fa-map-marker-alt"></i> ${event.location || event.venue}</span>
                    </div>
                    <div class="event-footer">
                        <span class="event-seats"><i class="fas fa-chair"></i> ${Number(event.available_seats).toLocaleString()} seats</span>
                        <button class="btn-book" onclick="bookEvent(${event.id}, '${event.type}')">Book Now</button>
                    </div>
                </div>
            `;
            grid.appendChild(card);
        });
    }

    function getMockFeaturedEvents() {
        return [
            { id: 1, title: 'Real Madrid vs Barcelona', type: 'football', event_date: '2026-06-15 21:00:00', price: 150, location: 'Madrid, Spain', venue: 'Santiago Bernabéu', available_seats: 80000 },
            { id: 7, title: 'Cairo to Dubai', type: 'flight', event_date: '2026-06-18 08:00:00', price: 350, location: 'Cairo → Dubai', venue: 'Cairo Airport', available_seats: 150 },
            { id: 12, title: 'Amr Diab Live', type: 'concert', event_date: '2026-06-28 20:00:00', price: 100, location: 'Cairo, Egypt', venue: 'Cairo Festival City', available_seats: 5000 },
            { id: 2, title: 'Liverpool vs Man City', type: 'football', event_date: '2026-06-20 17:30:00', price: 120, location: 'Liverpool, England', venue: 'Anfield', available_seats: 50000 },
            { id: 13, title: 'Coldplay World Tour', type: 'concert', event_date: '2026-07-08 19:00:00', price: 250, location: 'London, UK', venue: 'Wembley Stadium', available_seats: 60000 },
            { id: 8, title: 'London to New York', type: 'flight', event_date: '2026-06-22 10:00:00', price: 850, location: 'London → New York', venue: 'Heathrow Airport', available_seats: 280 }
        ];
    }

    loadFeaturedEvents();

    checkAuthState();

    // FIX: Build auth URL once for reuse
    const authApiUrl = new URL('../../backend/auth.php', window.location.href).href;

    async function checkAuthState() {
        try {
            const formData = new FormData();
            formData.append('action', 'check');
            const response = await fetch(authApiUrl, { method: 'POST', body: formData });
            const data = await response.json();

            if (data.loggedIn && data.user) {
                document.getElementById('navAuth').style.display = 'none';
                document.getElementById('navUser').style.display = 'flex';
                document.getElementById('userGreeting').textContent = `Hi, ${data.user.name}`;
            }
        } catch (e) {
            // Silent fail — auth check is optional
        }
    }

    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', async () => {
            try {
                const formData = new FormData();
                formData.append('action', 'logout');
                await fetch(authApiUrl, { method: 'POST', body: formData });
                document.getElementById('navAuth').style.display = 'flex';
                document.getElementById('navUser').style.display = 'none';
            } catch (e) {
                console.error('Logout error:', e);
            }
        });
    }

    const contactForm = document.getElementById('contactForm');
    if (contactForm) {
        contactForm.addEventListener('submit', (e) => {
            e.preventDefault();
            alert('Thank you for your message! We will get back to you soon.');
            contactForm.reset();
        });
    }

    const revealObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('revealed');
            }
        });
    }, { threshold: 0.1 });

    document.querySelectorAll('.service-card, .step-card, .event-card').forEach(el => {
        el.style.opacity = '0';
        el.style.transform = 'translateY(30px)';
        el.style.transition = 'all 0.6s ease-out';
        revealObserver.observe(el);
    });

    const style = document.createElement('style');
    style.textContent = `.revealed { opacity: 1 !important; transform: translateY(0) !important; }`;
    document.head.appendChild(style);
});

async function bookEvent(eventId, type) {
    // FIX: Compute URLs inside the function (global scope, no access to closure vars)
    const authUrl    = new URL('../../backend/auth.php',    window.location.href).href;
    const bookingUrl = new URL('../../backend/booking.php', window.location.href).href;

    try {
        const formData = new FormData();
        formData.append('action', 'check');
        const authRes  = await fetch(authUrl, { method: 'POST', body: formData });
        const authData = await authRes.json();

        if (!authData.loggedIn) {
            if (confirm('You need to sign in to book. Go to login page?')) {
                window.location.href = '../auth/login.html';
            }
            return;
        }

        if (!confirm('Confirm booking for this event?')) return;

        const bookData = new FormData();
        bookData.append('action',   'book');
        bookData.append('event_id', eventId);
        bookData.append('type',     type);
        bookData.append('quantity', 1);

        const res  = await fetch(bookingUrl, { method: 'POST', body: bookData });
        const data = await res.json();

        alert(data.message);
    } catch (error) {
        alert('Booking failed. Please try again.');
    }
}
