document.addEventListener('DOMContentLoaded', () => {
    let allMatches = [];

    const navToggle = document.getElementById('navToggle');
    const navMenu = document.getElementById('navMenu');
    if (navToggle) navToggle.addEventListener('click', () => navMenu.classList.toggle('active'));

    checkAuthState();
    loadMatches();

    async function loadMatches() {
        const grid = document.getElementById('matchesGrid');
        grid.innerHTML = '<div style="grid-column:1/-1;text-align:center;padding:40px;color:rgba(255,255,255,0.4)"><i class="fas fa-spinner fa-spin" style="font-size:32px"></i><p style="margin-top:12px">Loading matches...</p></div>';

        try {
            allMatches = await FootballAPI.getMatches();
        } catch (e) {
            allMatches = FootballAPI.getMockData();
        }
        renderMatches(allMatches);
    }

    function renderMatches(matches) {
        const grid = document.getElementById('matchesGrid');
        const noResults = document.getElementById('noResults');

        if (matches.length === 0) {
            grid.innerHTML = '';
            noResults.style.display = 'block';
            return;
        }

        noResults.style.display = 'none';
        grid.innerHTML = '';

        matches.forEach((match, i) => {
            const details = match.details || {};
            const date = new Date(match.event_date);
            const dateStr = date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
            const timeStr = date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

            const card = document.createElement('div');
            card.className = 'match-card';
            card.style.opacity = '0';
            card.style.transform = 'translateY(20px)';
            card.innerHTML = `
                <div class="match-header">
                    <span class="match-league"><i class="fas fa-trophy"></i> ${details.league || 'League'}</span>
                    <span class="match-date">${dateStr}</span>
                </div>
                <div class="match-body">
                    <div class="match-teams">
                        <div class="team">
                            <div class="team-logo"><i class="fas fa-shield-alt"></i></div>
                            <div class="team-name">${details.home_team || 'Home'}</div>
                        </div>
                        <div class="match-vs">VS</div>
                        <div class="team">
                            <div class="team-logo"><i class="fas fa-shield-alt"></i></div>
                            <div class="team-name">${details.away_team || 'Away'}</div>
                        </div>
                    </div>
                    <div class="match-info">
                        <span><i class="fas fa-map-marker-alt"></i> ${details.stadium || match.venue || 'Stadium'}</span>
                        <span><i class="fas fa-clock"></i> ${timeStr}</span>
                        <span><i class="fas fa-users"></i> ${Number(match.available_seats).toLocaleString()} seats available</span>
                    </div>
                    <div class="match-footer">
                        <div class="match-price">$${parseFloat(match.price).toFixed(0)} <small>/ticket</small></div>
                        <button class="btn-book-match" onclick="bookEvent(${match.id}, 'football')">Book Now</button>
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
            if (!keyword) {
                applyActiveFilter();
                return;
            }
            const filtered = allMatches.filter(m => {
                const d = m.details || {};
                return m.title.toLowerCase().includes(keyword) ||
                    (d.home_team && d.home_team.toLowerCase().includes(keyword)) ||
                    (d.away_team && d.away_team.toLowerCase().includes(keyword)) ||
                    (d.league && d.league.toLowerCase().includes(keyword)) ||
                    (d.stadium && d.stadium.toLowerCase().includes(keyword));
            });
            renderMatches(filtered);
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
            renderMatches(allMatches);
        } else {
            const filtered = allMatches.filter(m => {
                const d = m.details || {};
                return d.league && d.league.toLowerCase().includes(filter.toLowerCase());
            });
            renderMatches(filtered);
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
        if (!confirm('Confirm booking for this match?')) return;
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
