const FlightsAPI = {
    baseUrl: '../../backend/booking.php',

    async getFlights() {
        try {
            const response = await fetch(`${this.baseUrl}?action=get_events&type=flight`);
            const data = await response.json();
            if (data.success && data.events.length > 0) {
                return data.events;
            }
            return this.getMockData();
        } catch (error) {
            console.warn('Flights API unavailable, using mock data:', error);
            return this.getMockData();
        }
    },

    async searchFlights(filters = {}) {
        const flights = await this.getFlights();
        return flights.filter(flight => {
            const details = flight.details || {};
            let match = true;

            if (filters.departure) {
                match = match && details.departure_city &&
                    details.departure_city.toLowerCase().includes(filters.departure.toLowerCase());
            }
            if (filters.destination) {
                match = match && details.arrival_city &&
                    details.arrival_city.toLowerCase().includes(filters.destination.toLowerCase());
            }
            if (filters.date) {
                match = match && flight.event_date.startsWith(filters.date);
            }
            if (filters.flightClass && filters.flightClass !== 'all') {
                match = match && details.class === filters.flightClass;
            }

            return match;
        });
    },

    getMockData() {
        return [
            {
                id: 7,
                title: 'Cairo to Dubai',
                type: 'flight',
                description: 'Direct flight - EgyptAir',
                location: 'Cairo → Dubai',
                venue: 'Cairo International Airport',
                event_date: '2026-06-18 08:00:00',
                price: 350.00,
                available_seats: 150,
                total_seats: 200,
                status: 'active',
                details: {
                    airline: 'EgyptAir',
                    flight_number: 'MS-901',
                    departure_city: 'Cairo',
                    arrival_city: 'Dubai',
                    departure_time: '2026-06-18 08:00:00',
                    arrival_time: '2026-06-18 12:30:00',
                    class: 'economy'
                }
            },
            {
                id: 8,
                title: 'London to New York',
                type: 'flight',
                description: 'Transatlantic - British Airways',
                location: 'London → New York',
                venue: 'Heathrow Airport',
                event_date: '2026-06-22 10:00:00',
                price: 850.00,
                available_seats: 280,
                total_seats: 350,
                status: 'active',
                details: {
                    airline: 'British Airways',
                    flight_number: 'BA-178',
                    departure_city: 'London',
                    arrival_city: 'New York',
                    departure_time: '2026-06-22 10:00:00',
                    arrival_time: '2026-06-22 13:00:00',
                    class: 'economy'
                }
            },
            {
                id: 9,
                title: 'Paris to Tokyo',
                type: 'flight',
                description: 'Long haul - Air France',
                location: 'Paris → Tokyo',
                venue: 'Charles de Gaulle Airport',
                event_date: '2026-07-05 14:00:00',
                price: 1200.00,
                available_seats: 200,
                total_seats: 300,
                status: 'active',
                details: {
                    airline: 'Air France',
                    flight_number: 'AF-276',
                    departure_city: 'Paris',
                    arrival_city: 'Tokyo',
                    departure_time: '2026-07-05 14:00:00',
                    arrival_time: '2026-07-06 09:00:00',
                    class: 'economy'
                }
            },
            {
                id: 10,
                title: 'Dubai to Istanbul',
                type: 'flight',
                description: 'Emirates Premium',
                location: 'Dubai → Istanbul',
                venue: 'Dubai International Airport',
                event_date: '2026-07-12 06:00:00',
                price: 450.00,
                available_seats: 180,
                total_seats: 250,
                status: 'active',
                details: {
                    airline: 'Emirates',
                    flight_number: 'EK-121',
                    departure_city: 'Dubai',
                    arrival_city: 'Istanbul',
                    departure_time: '2026-07-12 06:00:00',
                    arrival_time: '2026-07-12 10:30:00',
                    class: 'business'
                }
            },
            {
                id: 11,
                title: 'Cairo to London',
                type: 'flight',
                description: 'Direct flight - EgyptAir',
                location: 'Cairo → London',
                venue: 'Cairo International Airport',
                event_date: '2026-07-20 11:00:00',
                price: 600.00,
                available_seats: 160,
                total_seats: 220,
                status: 'active',
                details: {
                    airline: 'EgyptAir',
                    flight_number: 'MS-777',
                    departure_city: 'Cairo',
                    arrival_city: 'London',
                    departure_time: '2026-07-20 11:00:00',
                    arrival_time: '2026-07-20 15:00:00',
                    class: 'economy'
                }
            }
        ];
    }
};
