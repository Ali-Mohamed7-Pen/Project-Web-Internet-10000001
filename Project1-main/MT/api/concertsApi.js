const ConcertsAPI = {
    baseUrl: '../../backend/booking.php',

    async getConcerts() {
        try {
            const response = await fetch(`${this.baseUrl}?action=get_events&type=concert`);
            const data = await response.json();
            if (data.success && data.events.length > 0) {
                return data.events;
            }
            return this.getMockData();
        } catch (error) {
            console.warn('Concerts API unavailable, using mock data:', error);
            return this.getMockData();
        }
    },

    async searchConcerts(keyword) {
        const concerts = await this.getConcerts();
        const lowerKey = keyword.toLowerCase();
        return concerts.filter(concert => {
            const details = concert.details || {};
            return (
                concert.title.toLowerCase().includes(lowerKey) ||
                (details.artist && details.artist.toLowerCase().includes(lowerKey)) ||
                (details.genre && details.genre.toLowerCase().includes(lowerKey)) ||
                (details.venue && details.venue.toLowerCase().includes(lowerKey)) ||
                concert.location.toLowerCase().includes(lowerKey)
            );
        });
    },

    getMockData() {
        return [
            {
                id: 12,
                title: 'Amr Diab Live',
                type: 'concert',
                description: 'The legendary Amr Diab live in concert',
                location: 'Cairo, Egypt',
                venue: 'Cairo Festival City',
                event_date: '2026-06-28 20:00:00',
                price: 100.00,
                available_seats: 5000,
                total_seats: 8000,
                status: 'active',
                details: {
                    artist: 'Amr Diab',
                    genre: 'Arabic Pop',
                    venue: 'Cairo Festival City',
                    concert_date: '2026-06-28 20:00:00'
                }
            },
            {
                id: 13,
                title: 'Coldplay World Tour',
                type: 'concert',
                description: 'Music of the Spheres World Tour',
                location: 'London, UK',
                venue: 'Wembley Stadium',
                event_date: '2026-07-08 19:00:00',
                price: 250.00,
                available_seats: 60000,
                total_seats: 90000,
                status: 'active',
                details: {
                    artist: 'Coldplay',
                    genre: 'Alternative Rock',
                    venue: 'Wembley Stadium',
                    concert_date: '2026-07-08 19:00:00'
                }
            },
            {
                id: 14,
                title: 'The Weeknd After Hours',
                type: 'concert',
                description: 'After Hours Til Dawn Tour',
                location: 'Los Angeles, USA',
                venue: 'SoFi Stadium',
                event_date: '2026-07-18 20:00:00',
                price: 180.00,
                available_seats: 50000,
                total_seats: 70000,
                status: 'active',
                details: {
                    artist: 'The Weeknd',
                    genre: 'R&B / Pop',
                    venue: 'SoFi Stadium',
                    concert_date: '2026-07-18 20:00:00'
                }
            },
            {
                id: 15,
                title: 'Ed Sheeran Mathematics',
                type: 'concert',
                description: 'Mathematics Tour 2026',
                location: 'Paris, France',
                venue: 'Stade de France',
                event_date: '2026-08-01 19:30:00',
                price: 200.00,
                available_seats: 70000,
                total_seats: 80000,
                status: 'active',
                details: {
                    artist: 'Ed Sheeran',
                    genre: 'Pop / Folk',
                    venue: 'Stade de France',
                    concert_date: '2026-08-01 19:30:00'
                }
            },
            {
                id: 16,
                title: 'Travis Scott Utopia',
                type: 'concert',
                description: 'Utopia World Tour',
                location: 'Dubai, UAE',
                venue: 'Coca-Cola Arena',
                event_date: '2026-08-10 21:00:00',
                price: 300.00,
                available_seats: 15000,
                total_seats: 17000,
                status: 'active',
                details: {
                    artist: 'Travis Scott',
                    genre: 'Hip Hop / Rap',
                    venue: 'Coca-Cola Arena',
                    concert_date: '2026-08-10 21:00:00'
                }
            }
        ];
    }
};
