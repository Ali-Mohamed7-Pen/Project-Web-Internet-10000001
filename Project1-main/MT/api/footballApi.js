const FootballAPI = {
    baseUrl: '../../backend/booking.php',

    async getMatches() {
        try {
            const response = await fetch(`${this.baseUrl}?action=get_events&type=football`);
            const data = await response.json();
            if (data.success && data.events.length > 0) {
                return data.events;
            }
            return this.getMockData();
        } catch (error) {
            console.warn('Football API unavailable, using mock data:', error);
            return this.getMockData();
        }
    },

    async searchMatches(keyword) {
        const matches = await this.getMatches();
        const lowerKey = keyword.toLowerCase();
        return matches.filter(match => {
            const details = match.details || {};
            return (
                match.title.toLowerCase().includes(lowerKey) ||
                (details.home_team && details.home_team.toLowerCase().includes(lowerKey)) ||
                (details.away_team && details.away_team.toLowerCase().includes(lowerKey)) ||
                (details.league && details.league.toLowerCase().includes(lowerKey)) ||
                (details.stadium && details.stadium.toLowerCase().includes(lowerKey))
            );
        });
    },

    getMockData() {
        return [
            {
                id: 1,
                title: 'Real Madrid vs Barcelona',
                type: 'football',
                description: 'El Clasico - La Liga matchday 32',
                location: 'Madrid, Spain',
                venue: 'Santiago Bernabéu',
                event_date: '2026-06-15 21:00:00',
                price: 150.00,
                available_seats: 80000,
                total_seats: 81044,
                status: 'active',
                details: {
                    home_team: 'Real Madrid',
                    away_team: 'Barcelona',
                    league: 'La Liga',
                    stadium: 'Santiago Bernabéu',
                    match_date: '2026-06-15 21:00:00'
                }
            },
            {
                id: 2,
                title: 'Liverpool vs Man City',
                type: 'football',
                description: 'Premier League - Title decider',
                location: 'Liverpool, England',
                venue: 'Anfield',
                event_date: '2026-06-20 17:30:00',
                price: 120.00,
                available_seats: 50000,
                total_seats: 54074,
                status: 'active',
                details: {
                    home_team: 'Liverpool',
                    away_team: 'Manchester City',
                    league: 'Premier League',
                    stadium: 'Anfield',
                    match_date: '2026-06-20 17:30:00'
                }
            },
            {
                id: 3,
                title: 'PSG vs Bayern Munich',
                type: 'football',
                description: 'Champions League Semi-Final',
                location: 'Paris, France',
                venue: 'Parc des Princes',
                event_date: '2026-07-01 21:00:00',
                price: 200.00,
                available_seats: 45000,
                total_seats: 47929,
                status: 'active',
                details: {
                    home_team: 'PSG',
                    away_team: 'Bayern Munich',
                    league: 'Champions League',
                    stadium: 'Parc des Princes',
                    match_date: '2026-07-01 21:00:00'
                }
            },
            {
                id: 4,
                title: 'AC Milan vs Inter Milan',
                type: 'football',
                description: 'Derby della Madonnina - Serie A',
                location: 'Milan, Italy',
                venue: 'San Siro',
                event_date: '2026-07-10 20:45:00',
                price: 130.00,
                available_seats: 75000,
                total_seats: 80018,
                status: 'active',
                details: {
                    home_team: 'AC Milan',
                    away_team: 'Inter Milan',
                    league: 'Serie A',
                    stadium: 'San Siro',
                    match_date: '2026-07-10 20:45:00'
                }
            },
            {
                id: 5,
                title: 'Juventus vs Napoli',
                type: 'football',
                description: 'Serie A - Top of the table clash',
                location: 'Turin, Italy',
                venue: 'Allianz Stadium',
                event_date: '2026-07-15 18:00:00',
                price: 110.00,
                available_seats: 40000,
                total_seats: 41507,
                status: 'active',
                details: {
                    home_team: 'Juventus',
                    away_team: 'Napoli',
                    league: 'Serie A',
                    stadium: 'Allianz Stadium',
                    match_date: '2026-07-15 18:00:00'
                }
            },
            {
                id: 6,
                title: 'Al Ahly vs Zamalek',
                type: 'football',
                description: 'Cairo Derby - Egyptian Premier League',
                location: 'Cairo, Egypt',
                venue: 'Cairo International Stadium',
                event_date: '2026-06-25 20:00:00',
                price: 50.00,
                available_seats: 70000,
                total_seats: 75000,
                status: 'active',
                details: {
                    home_team: 'Al Ahly',
                    away_team: 'Zamalek',
                    league: 'Egyptian Premier League',
                    stadium: 'Cairo International Stadium',
                    match_date: '2026-06-25 20:00:00'
                }
            }
        ];
    }
};
