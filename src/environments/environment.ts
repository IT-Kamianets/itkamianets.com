// Public Firebase web config. It is not a secret: Firestore security rules protect the data.
export const environment = {
	// Our API (API ITKP). It sends the Telegram notice about each new entry to the team chat.
	apiUrl: 'https://it.webart.work',
	firebase: {
		apiKey: 'AIzaSyChJKid4qSJdWA1laLzIcKvE8D8_E63hU0',
		authDomain: 'it-kamianets.firebaseapp.com',
		projectId: 'it-kamianets',
		storageBucket: 'it-kamianets.firebasestorage.app',
		messagingSenderId: '465681267451',
		appId: '1:465681267451:web:98bdf095b01da56a834e5e',
		measurementId: 'G-WZ3DCCM30Z',
	},
};
