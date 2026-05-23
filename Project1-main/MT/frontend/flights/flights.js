document.addEventListener('DOMContentLoaded', () => {
    let allFlights = [];

    const navToggle = document.getElementById('navToggle');
    const navMenu = document.getElementById('navMenu');
    if (navToggle) navToggle.addEventListener('click', () => navMenu.classList.toggle('active'));

    checkAuthState();
    loadFlights();

    async function loadFlights() {
        const list = document.getElementById('flightsList');
        list.innerHTML = '<div style="text-align:center;padding:40px;color:rgba(255,255,255,0.4)"><i class="fas fa-spinner fa-spin" style="font-size:32px"></i><p style="margin-top:12px">Loading flights...</p></div>';

        try {
            allFlights = await FlightsAPI.getFlights();
        } catch (e) {
            allFlights = FlightsAPI.getMockData();
        }
        renderFlights(allFlights);
    }

    function renderFlights(flights) {
        const list = document.getElementById('flightsList');
        const noResults = document.getElementById('noResults');
        const count = document.getElementById('resultsCount');

        if (flights.length === 0) {
            list.innerHTML = '';
            noResults.style.display = 'block';
            count.textContent = '0 flights found';
            return;
        }

        noResults.style.display = 'none';
        count.textContent = `${flights.length} flight${flights.length > 1 ? 's' : ''} found`;
        list.innerHTML = '';

        flights.forEach((flight, i) => {
            const d = flight.details || {};
            const depTime = new Date(d.departure_time || flight.event_date);
            const arrTime = new Date(d.arrival_time || flight.event_date);
            const depStr = depTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
            const arrStr = arrTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

            const diffMs = arrTime - depTime;
            const hours = Math.floor(diffMs / 3600000);
            const mins = Math.floor((diffMs % 3600000) / 60000);
            const duration = `${hours}h ${mins}m`;

            const flightClass = d.class || 'economy';
            const classLabel = flightClass.charAt(0).toUpperCase() + flightClass.slice(1);

            const card = document.createElement('div');
            card.className = 'flight-card';
            card.style.opacity = '0';
            card.style.transform = 'translateY(20px)';
            card.innerHTML = `
                <div class="flight-airline">
                    <div class="airline-logo"><i class="fas fa-plane"></i></div>
                    <div class="airline-info">
                        <h4>${d.airline || 'Airline'}</h4>
                        <span>${d.flight_number || ''}</span>
                    </div>
                </div>
                <div class="flight-route">
                    <div class="flight-city">
                        <div class="city-code">${(d.departure_city || 'DEP').substring(0, 3).toUpperCase()}</div>
                        <div class="city-time">${depStr}</div>
                    </div>
                    <div class="flight-path">
                        <div class="flight-duration">${duration}</div>
                        <div class="flight-line"></div>
                        <div class="flight-stops">Direct</div>
                    </div>
                    <div class="flight-city">
                        <div class="city-code">${(d.arrival_city || 'ARR').substring(0, 3).toUpperCase()}</div>
                        <div class="city-time">${arrStr}</div>
                    </div>
                </div>
                <div class="flight-class-badge class-${flightClass}">${classLabel}</div>
                <div class="flight-price-section">
                    <div class="flight-price">$${parseFloat(flight.price).toFixed(0)} <small>/person</small></div>
                    <button class="btn-book-flight" onclick="bookEvent(${flight.id}, 'flight')">Book Flight</button>
                </div>
            `;
            list.appendChild(card);

            setTimeout(() => {
                card.style.transition = 'all 0.5s ease-out';
                card.style.opacity = '1';
                card.style.transform = 'translateY(0)';
            }, i * 100);
        });
    }

    document.getElementById('searchForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const filters = {
            departure: document.getElementById('departure').value.trim(),
            destination: document.getElementById('destination').value.trim(),
            date: document.getElementById('flightDate').value,
            flightClass: document.getElementById('flightClass').value
        };

        if (!filters.departure && !filters.destination && !filters.date && filters.flightClass === 'all') {
            renderFlights(allFlights);
            return;
        }

        const filtered = allFlights.filter(flight => {
            const d = flight.details || {};
            let match = true;
            if (filters.departure) {
                match = match && d.departure_city && d.departure_city.toLowerCase().includes(filters.departure.toLowerCase());
            }
            if (filters.destination) {
                match = match && d.arrival_city && d.arrival_city.toLowerCase().includes(filters.destination.toLowerCase());
            }
            if (filters.date) {
                match = match && flight.event_date.startsWith(filters.date);
            }
            if (filters.flightClass && filters.flightClass !== 'all') {
                match = match && d.class === filters.flightClass;
            }
            return match;
        });
        renderFlights(filtered);
    });

    document.getElementById('swapCities').addEventListener('click', () => {
        const dep = document.getElementById('departure');
        const dest = document.getElementById('destination');
        const temp = dep.value;
        dep.value = dest.value;
        dest.value = temp;
    });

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
        if (!confirm('Confirm booking for this flight?')) return;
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
