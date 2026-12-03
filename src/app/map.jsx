import { useRouter } from "expo-router";
import { Image } from "expo-image";
import * as Location from "expo-location";
import { useEffect, useState } from "react";
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import MapView, { Marker } from "react-native-maps";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { api } from "@/lib/api";
import { photoUrl, toEvent } from "@/lib/events";
import MapPin from "@/components/mappin";
import SmallHeader, { smallHeaderHeight } from "@/components/smallheader";
import { navHeight } from "@/components/nav";
import { Avatar, Button } from "@/components/ui";

const brussels = { latitude: 50.8503, longitude: 4.3517 };

function distanceKm(a, b) {
	const rad = Math.PI / 180;
	const dLat = (b.latitude - a.latitude) * rad;
	const dLon = (b.longitude - a.longitude) * rad;
	const h =
		Math.sin(dLat / 2) ** 2 +
		Math.cos(a.latitude * rad) * Math.cos(b.latitude * rad) * Math.sin(dLon / 2) ** 2;
	return Math.round(12742 * Math.asin(Math.sqrt(h)));
}

export default function MapScreen() {
	const router = useRouter();
	const insets = useSafeAreaInsets();
	const [events, setEvents] = useState([]);
	const [friends, setFriends] = useState([]);
	const [friendEvents, setFriendEvents] = useState([]);
	const [position, setPosition] = useState(brussels);
	const [friend, setFriend] = useState(null);
	const [selected, setSelected] = useState(null);

	useEffect(() => {
		async function load() {
			let page = 1;
			let lastPage = 1;
			const all = [];
			while (page <= lastPage) {
				const result = await api(`/events?page=${page}`);
				all.push(...result.data.map(toEvent));
				lastPage = result.last_page;
				page++;
			}
			setEvents(all);

			const me = await api("/me");
			const friendships = await api("/friends");
			setFriends(
				friendships
					.filter((item) => item.status === "accepted")
					.map((item) => (item.requester.id === me.id ? item.addressee : item.requester)),
			);
			const items = await api("/friends/events");
			setFriendEvents(items.filter((item) => item.event).map((item) => ({ user: item.user, event: toEvent(item.event) })));
		}
		load().catch(() => {});

		Location.requestForegroundPermissionsAsync().then(async ({ status }) => {
			if (status !== "granted") return;
			const { coords } = await Location.getCurrentPositionAsync({});
			setPosition(coords);
		});
	}, []);

	const friendIds = friendEvents.map((item) => item.event.id);
	const shown = (
		friend ? friendEvents.filter((item) => item.user.id === friend.id).map((item) => item.event) : events
	).filter((event) => event.latitude && event.longitude);
	const selectedEvent = shown.find((event) => event.id === selected);

	async function pickEvent(event) {
		setSelected(event.id);
		if (friend) await api(`/events/${event.id}/going`, { method: "POST" }).catch(() => {});
	}

	function pickFriend(person) {
		setFriend(friend?.id === person.id ? null : person);
		setSelected(null);
	}

	return (
		<View style={[styles.screen, { paddingTop: insets.top + smallHeaderHeight }]}>
			<SmallHeader title="Kaart" />
			<View style={styles.mapBox}>
				<MapView
					style={styles.map}
					userInterfaceStyle="dark"
					initialRegion={{ ...brussels, latitudeDelta: 0.03, longitudeDelta: 0.03 }}
				>
					{shown.map((event) => (
						<Marker
							key={event.id}
							coordinate={{ latitude: event.latitude, longitude: event.longitude }}
							onPress={() => pickEvent(event)}
						>
							<MapPin friend={friend || friendIds.includes(event.id)} grey={selected === event.id} />
						</Marker>
					))}
				</MapView>

				{friend && (
					<Text style={styles.label}>
						{friend.name} gaat naar <Text style={styles.green}>{shown.length}</Text> events
					</Text>
				)}

				<View style={[styles.bottom, { bottom: navHeight + 16 }]}>
					{selectedEvent && (
						<TouchableOpacity
							activeOpacity={0.9}
							style={styles.card}
							onPress={() => pickEvent(selectedEvent)}
						>
							<View style={styles.cardRow}>
								<Image source={{ uri: photoUrl(selectedEvent.photo, 160, 160) }} style={styles.photo} contentFit="cover" />
								<Text style={styles.title} numberOfLines={3}>
									{selectedEvent.title}
								</Text>
								<TouchableOpacity onPress={() => setSelected(null)} style={styles.close}>
									<Text style={styles.closeText}>X</Text>
								</TouchableOpacity>
							</View>
							<View style={styles.cardRow}>
								<Text style={styles.info}>{selectedEvent.dateText?.slice(0, 5)}</Text>
								<Text style={styles.info}>
									{selectedEvent.startTime}
									{selectedEvent.endTime ? ` - ${selectedEvent.endTime}` : ""}
								</Text>
								<Text style={[styles.info, styles.grow]}>
									{distanceKm(position, selectedEvent)}km
								</Text>
								<Button label="Info" onPress={() => router.push(`/event/${selectedEvent.id}`)} />
							</View>
						</TouchableOpacity>
					)}

					<ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.friends}>
						{friends.map((person) => (
							<TouchableOpacity key={person.id} onPress={() => pickFriend(person)}>
								<Avatar
									uri={person.avatar_url}
									size={52}
									name={person.name}
									selected={friend?.id === person.id}
								/>
							</TouchableOpacity>
						))}
					</ScrollView>
				</View>
			</View>
		</View>
	);
}

const styles = StyleSheet.create({
	screen: {
		flex: 1,
		backgroundColor: "#3F3F46",
	},
	mapBox: {
		flex: 1,
		borderTopLeftRadius: 28,
		borderTopRightRadius: 28,
		overflow: "hidden",
	},
	map: {
		flex: 1,
	},
	label: {
		position: "absolute",
		top: 16,
		left: 16,
		backgroundColor: "#340C7F",
		color: "#FFFFFF",
		fontFamily: "Poppins",
		fontSize: 16,
		paddingVertical: 8,
		paddingHorizontal: 16,
		borderRadius: 16,
		overflow: "hidden",
	},
	green: {
		color: "#1EFF00",
	},
	bottom: {
		position: "absolute",
		left: 16,
		right: 16,
		gap: 16,
	},
	card: {
		backgroundColor: "#340C7F",
		borderRadius: 24,
		padding: 12,
		gap: 12,
	},
	cardRow: {
		flexDirection: "row",
		alignItems: "center",
		gap: 16,
	},
	photo: {
		width: 77,
		height: 77,
		borderRadius: 16,
	},
	title: {
		flex: 1,
		color: "#FFFFFF",
		fontFamily: "Reservation-Wide",
		fontSize: 16,
	},
	close: {
		alignSelf: "flex-start",
	},
	closeText: {
		color: "#1EFF00",
		fontSize: 16,
	},
	info: {
		color: "#FFFFFF",
		fontFamily: "Poppins",
		fontSize: 16,
	},
	grow: {
		flex: 1,
	},
	friends: {
		backgroundColor: "#340C7F",
		borderRadius: 24,
		padding: 12,
		gap: 20,
	},
});
