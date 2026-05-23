document.addEventListener('DOMContentLoaded', () => {
    let allConcerts = [];

    const navToggle = document.getElementById('navToggle');
    const navMenu = document.getElementById('navMenu');
    if (navToggle) navToggle.addEventListener('click', () => navMenu.classList.toggle('active'));

    checkAuthState();
    loadConcerts();

    const gradients = [
        'linear-gradient(135deg, #1a0a2e, #2d1b4e)',
        'linear-gradient(135deg, #2e0a1a, #4e1b2d)',
        'linear-gradient(135deg, #0a1a2e, #1b2d4e)',
        'linear-gradient(135deg, #2e1a0a, #4e2d1b)',
        'linear-gradient(135deg, #0a2e1a, #1b4e2d)',
    ];

    async function loadConcerts() {
        const grid = document.getElementById('concertsGrid');
        grid.innerHTML = '<div style="grid-column:1/-1;text-align:center;padding:40px;color:rgba(255,255,255,0.4)"><i class="fas fa-spinner fa-spin" style="font-size:32px"></i><p style="margin-top:12px">Loading concerts...</p></div>';

        try {
            allConcerts = await ConcertsAPI.getConcerts();
        } catch (e) {
            allConcerts = ConcertsAPI.getMockData();
        }
        renderConcerts(allConcerts);
    }

    function renderConcerts(concerts) {
        const grid = document.getElementById('concertsGrid');
        const noResults = document.getElementById('noResults');

        if (concerts.length === 0) {
            grid.innerHTML = '';
            noResults.style.display = 'block';
            return;
        }

        noResults.style.display = 'none';
        grid.innerHTML = '';

        concerts.forEach((concert, i) => {
            const d = concert.details || {};
            const date = new Date(concert.event_date);
            const dateStr = date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
            const timeStr = date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
            const artistName = d.artist || concert.title;
            const initial = artistName.charAt(0).toUpperCase();
            const genre = d.genre || 'Music';
            const bg = gradients[i % gradients.length];

            const card = document.createElement('div');
            card.className = 'concert-card';
            card.style.opacity = '0';
            card.style.transform = 'translateY(20px)';
            card.innerHTML = `
                <div class="concert-image">
                    <div class="concert-bg-gradient" style="background: ${bg}">
                        <div class="artist-initial">${initial}</div>
                    </div>
                    <span class="concert-genre-badge">${genre}</span>
                    <span class="concert-price-tag">$${parseFloat(concert.price).toFixed(0)}</span>
                </div>
                <div class="concert-body">
                    <h3>${concert.title}</h3>
                    <div class="concert-artist"><i class="fas fa-microphone-alt"></i> ${artistName}</div>
                    <div class="concert-meta">
                        <span><i class="fas fa-calendar"></i> ${dateStr} at ${timeStr}</span>
                        <span><i class="fas fa-map-marker-alt"></i> ${d.venue || concert.venue || concert.location}</span>
                        <span><i class="fas fa-globe"></i> ${concert.location}</span>
                    </div>
                    <div class="concert-footer">
                        <span class="concert-seats"><i class="fas fa-chair"></i> ${Number(concert.available_seats).toLocaleString()} seats</span>
                        <button class="btn-book-concert" onclick="bookEvent(${concert.id}, 'concert')">Get Tickets</button>
                    </div>
                </div>
            `;
            grid.appendChild(card);

            setTimeout(() => {
                card.style.transition = 'all 0.5s ease-out';
                card.style.opacity = '1';
                card.style.transform = 'translateY(0)';
            }, i * 100);
        });
    }

    const searchInput = document.getElementById('searchInput');
    let searchTimeout;
    searchInput.addEventListener('input', () => {
        clearTimeout(searchTimeout);
        searchTimeout = setTimeout(() => {
            const keyword = searchInput.value.trim().toLowerCase();
            if (!keyword) { applyActiveFilter(); return; }
            const filtered = allConcerts.filter(c => {
                const d = c.details || {};
                return c.title.toLowerCase().includes(keyword) ||
                    (d.artist && d.artist.toLowerCase().includes(keyword)) ||
                    (d.genre && d.genre.toLowerCase().includes(keyword)) ||
                    (d.venue && d.venue.toLowerCase().includes(keyword)) ||
                    c.location.toLowerCase().includes(keyword);
            });
            renderConcerts(filtered);
        }, 300);
    });

    document.querySelectorAll('.chip').forEach(chip => {
        chip.addEventListener('click', () => {
            document.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
            chip.classList.add('active');
            applyActiveFilter();
        });
    });

    function applyActiveFilter() {
        const activeChip = document.querySelector('.chip.active');
        const filter = activeChip ? activeChip.dataset.filter : 'all';
        if (filter === 'all') {
            renderConcerts(allConcerts);
        } else {
            const filtered = allConcerts.filter(c => {
                const d = c.details || {};
                return d.genre && d.genre.toLowerCase().includes(filter.toLowerCase());
            });
            renderConcerts(filtered);
        }
    }

    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', async () => {
            const formData = new FormData();
            formData.append('action', 'logout');
            await fetch('../../backend/auth.php', { method: 'POST', body: formData });
            document.getElementById('navAuth').style.display = 'flex';
            document.getElementById('navUser').style.display = 'none';
        });
    }
});

async function checkAuthState() {
    try {
        const formData = new FormData();
        formData.append('action', 'check');
        const res = await fetch('../../backend/auth.php', { method: 'POST', body: formData });
        const data = await res.json();
        if (data.loggedIn && data.user) {
            document.getElementById('navAuth').style.display = 'none';
            document.getElementById('navUser').style.display = 'flex';
            document.getElementById('userGreeting').textContent = `Hi, ${data.user.name}`;
        }
    } catch (e) {}
}

async function bookEvent(eventId, type) {
    try {
        const formData = new FormData();
        formData.append('action', 'check');
        const authRes = await fetch('../../backend/auth.php', { method: 'POST', body: formData });
        const authData = await authRes.json();
        if (!authData.loggedIn) {
            if (confirm('You need to sign in to book. Go to login page?')) window.location.href = '../auth/login.html';
            return;
        }
        if (!confirm('Confirm booking for this concert?')) return;
        const bookData = new FormData();
        bookData.append('action', 'book');
        bookData.append('event_id', eventId);
        bookData.append('type', type);
        bookData.append('quantity', 1);
        const res = await fetch('../../backend/booking.php', { method: 'POST', body: bookData });
        const data = await res.json();
        alert(data.message);
    } catch (error) { alert('Booking failed. Please try again.'); }
}
