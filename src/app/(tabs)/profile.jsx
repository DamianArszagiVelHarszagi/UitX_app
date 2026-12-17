import ProfileCalendar from "@/components/profilecalender";
import SmallHeader from "@/components/smallheader";
import { AvatarStack, EmptyState } from "@/components/ui";
import { api } from "@/lib/api";
import { getDefaultCity } from "@/lib/location-pref";
import { Ionicons } from "@expo/vector-icons";
import { File } from "expo-file-system";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import {
	ActivityIndicator,
	Alert,
	ScrollView,
	StyleSheet,
	Text,
	TouchableOpacity,
	View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const MONTHS_SHORT = [
	"JAN", "FEB", "MRT", "APR", "MEI", "JUN",
	"JUL", "AUG", "SEP", "OKT", "NOV", "DEC",
];

function formatEventDate(isoString) {
	if (!isoString) return { day: "", month: "", time: "" };
	const day = isoString.slice(8, 10);
	const month = MONTHS_SHORT[Number(isoString.slice(5, 7)) - 1];
	const time = isoString.slice(11, 16);
	return { day, month, time };
}

export default function ProfileScreen() {
	const router = useRouter();
	const insets = useSafeAreaInsets();
	const { tab } = useLocalSearchParams();
	const [activeTab, setActiveTab] = useState("saved");
	const [selectedDate, setSelectedDate] = useState(null);
	const [user, setUser] = useState(null);
	const [city, setCity] = useState(null);
	const [events, setEvents] = useState([]);
	const [loaded, setLoaded] = useState(false);
	const [failed, setFailed] = useState(false);

	useFocusEffect(
		useCallback(() => {
			async function load() {
				const [me, rows, savedCity] = await Promise.all([api("/me"), api("/me/events"), getDefaultCity()]);
				const now = new Date();
				const myEvents = rows
					.filter((row) => row.event)
					.map((row) => {
						const end = row.event.payload?.endDate ?? row.event.start_date;
						return {
							event_id: row.event_id,
							title: row.event.title,
							location_name: row.event.location_name,
							start_date: row.event.start_date,
							is_going: row.is_going,
							is_saved: row.is_saved,
							is_over: end ? new Date(end) < now : false,
						};
					})
					.sort((a, b) => (a.start_date ?? "9").localeCompare(b.start_date ?? "9"));
				setUser(me);
				setCity(savedCity);
				setEvents(myEvents);
				setFailed(false);
			}
			load()
				.catch(() => setFailed(true))
				.finally(() => setLoaded(true));
		}, []),
	);

	useFocusEffect(
		useCallback(() => {
			if (tab !== "saved") return;
			setActiveTab("saved");
			setSelectedDate(null);
			router.setParams({ tab: undefined });
		}, [tab, router]),
	);

	const tabEvents = events.filter((event) =>
		activeTab === "upcoming"
			? event.is_going && !event.is_over
			: event.is_saved && !event.is_going && !event.is_over
	);

	const visibleEvents = selectedDate
		? tabEvents.filter((event) => event.start_date?.slice(0, 10) === selectedDate)
		: tabEvents;

	let emptyTitle = "Nog niets bewaard";
	let emptyText = "Swipe op Home naar rechts om een event te bewaren.";
	if (selectedDate) {
		emptyTitle = "Geen activiteiten op deze datum";
		emptyText = null;
	} else if (activeTab === "upcoming") {
		emptyTitle = "Nog geen plannen";
		emptyText = "Druk op Ik ga bij een event, dan staat het hier.";
	}

	async function toggleGoing(event) {
		const method = event.is_going ? "DELETE" : "POST";
		try {
			await api(`/events/${event.event_id}/going`, { method });
		} catch {
			Alert.alert("Niet gelukt", "Probeer het opnieuw.");
			return;
		}
		setEvents((current) =>
			current.map((item) =>
				item.event_id === event.event_id ? { ...item, is_going: method === "POST" } : item
			)
		);
	}

	async function choosePhoto() {
		const result = await ImagePicker.launchImageLibraryAsync({
			mediaTypes: ["images"],
			allowsEditing: true,
			aspect: [1, 1],
		});
		if (result.canceled) return;
		try {
			const image = await ImageManipulator.manipulate(result.assets[0].uri).resize({ width: 512 }).renderAsync();
			const small = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.8 });
			const form = new FormData();
			form.append("avatar", new File(small.uri));
			setUser(await api("/me/avatar", { method: "POST", body: form }));
		} catch (e) {
			Alert.alert("Niet gelukt", e.status === 422 ? "Deze foto kan niet. Kies een andere." : e.message);
		}
	}

	async function removePhoto() {
		try {
			setUser(await api("/me/avatar", { method: "DELETE" }));
		} catch (e) {
			Alert.alert("Niet gelukt", e.message);
		}
	}

	function editPhoto() {
		Alert.alert("Profielfoto", null, [
			{ text: "Kies een foto", onPress: choosePhoto },
			...(user?.avatar_url ? [{ text: "Foto verwijderen", style: "destructive", onPress: removePhoto }] : []),
			{ text: "Annuleren", style: "cancel" },
		]);
	}

	return (
		<View style={styles.screen}>
			<SmallHeader
				title="Profile"
				actionHref="/settings"
				actionIcon={require("@/assets/icons/settings_grey.svg")}
				actionAccessibilityLabel="Settings"
			/>

			<ScrollView
				style={styles.container}
				contentContainerStyle={[
					styles.content,
					{ paddingBottom: 140 + insets.bottom },
				]}
				showsVerticalScrollIndicator={false}
			>
				{!loaded && <ActivityIndicator size="large" color="#1EFF00" style={styles.loading} />}
				{failed && <EmptyState title="Kan je profiel niet laden" text="Controleer je verbinding." />}

				{user && (
					<>
						<View style={styles.profileSection}>
							<View>
								<AvatarStack uris={[user.avatar_url]} names={[user.name]} size={88} />
								<TouchableOpacity
									style={styles.editBadge}
									onPress={editPhoto}
									hitSlop={10}
									accessibilityRole="button"
									accessibilityLabel="Profielfoto veranderen"
								>
									<Ionicons name="pencil" size={14} color="#FFFFFF" />
								</TouchableOpacity>
							</View>

							<View style={styles.userInfo}>
								<Text style={styles.userName}>{user.name}</Text>
								{city && <Text style={styles.userCity}>{city.name}</Text>}
							</View>
						</View>

						<ProfileCalendar
							events={tabEvents}
							selectedDate={selectedDate}
							onSelectDate={setSelectedDate}
						/>

						<View style={styles.tabContainer} accessibilityRole="tablist">
							{[
								["saved", "Gesaved"],
								["upcoming", "In mijn planning"],
							].map(([key, label]) => {
								const selected = activeTab === key;
								return (
									<TouchableOpacity
										key={key}
										style={[styles.tabPill, selected && styles.tabPillActive]}
										onPress={() => {
											setActiveTab(key);
											setSelectedDate(null);
										}}
										accessibilityRole="tab"
										accessibilityState={{ selected }}
									>
										<Text style={[styles.tabText, selected && styles.tabTextActive]}>{label}</Text>
									</TouchableOpacity>
								);
							})}
						</View>

						{selectedDate && (
							<View style={styles.filterBar}>
								<Text style={styles.filterText}>Datum: {selectedDate}</Text>
								<TouchableOpacity onPress={() => setSelectedDate(null)}>
									<Text style={styles.clearFilterText}>Toon alles</Text>
								</TouchableOpacity>
							</View>
						)}

						<View style={styles.eventList}>
							{visibleEvents.length === 0 ? (
								<EmptyState title={emptyTitle} text={emptyText} />
							) : (
								visibleEvents.map((event) => {
									const { day, month, time } = formatEventDate(event.start_date);
									return (
										<View key={event.event_id} style={styles.eventRow}>
											<View style={styles.dateBox}>
												<Text style={styles.dateDay}>{day}</Text>
												<Text style={styles.dateMonth}>{month}</Text>
											</View>

											<TouchableOpacity
												style={styles.eventInfo}
												onPress={() =>
													router.push({
														pathname: "/detail",
														params: { id: event.event_id },
													})
												}
											>
												<Text style={styles.eventTitle}>{event.title}</Text>
												<Text style={styles.eventMeta}>
													{[event.location_name, time].filter(Boolean).join(" | ")}
												</Text>
											</TouchableOpacity>

											<TouchableOpacity
												style={[
													styles.goingButton,
													event.is_going
														? styles.goingButtonActive
														: styles.goingButtonInactive,
												]}
												onPress={() => toggleGoing(event)}
											>
												<Text
													style={[
														styles.goingButtonText,
														event.is_going
															? styles.goingButtonTextActive
															: styles.goingButtonTextInactive,
													]}
												>
													{event.is_going ? "✓ Going" : "Ik ga"}
												</Text>
											</TouchableOpacity>
										</View>
									);
								})
							)}
						</View>
					</>
				)}
			</ScrollView>
		</View>
	);
}

const styles = StyleSheet.create({
	screen: {
		flex: 1,
		backgroundColor: "#40404A",
	},
	container: {
		flex: 1,
	},
	content: {
		paddingHorizontal: 16,
	},
	loading: {
		marginTop: 40,
	},
	profileSection: {
		flexDirection: "row",
		alignItems: "center",
		gap: 16,
		marginBottom: 32,
	},
	editBadge: {
		position: "absolute",
		bottom: 0,
		right: 0,
		width: 28,
		height: 28,
		borderRadius: 14,
		backgroundColor: "#1EFF00",
		borderWidth: 2,
		borderColor: "#FFFFFF",
		alignItems: "center",
		justifyContent: "center",
	},
	userInfo: {
		flex: 1,
		justifyContent: "center",
		gap: 8,
	},
	userName: {
		fontSize: 24,
		lineHeight: 30,
		fontFamily: "Reservation-Wide",
		color: "#FFFFFF",
	},
	userCity: {
		fontSize: 14,
		fontFamily: "Reservation-Wide-Regular",
		color: "#FFFFFF",
	},
	tabContainer: {
		flexDirection: "row",
		backgroundColor: "#340C7F",
		borderRadius: 999,
		paddingVertical: 4,
		paddingHorizontal: 6,
		gap: 32,
		marginBottom: 32,
	},
	tabPill: {
		flex: 1,
		height: 40,
		borderRadius: 999,
		borderWidth: 1,
		borderColor: "#1EFF00",
		alignItems: "center",
		justifyContent: "center",
	},
	tabPillActive: {
		backgroundColor: "#1EFF00",
	},
	tabText: {
		fontSize: 16,
		fontFamily: "Poppins-Bold",
		color: "#1EFF00",
	},
	tabTextActive: {
		color: "#340C7F",
	},
	filterBar: {
		flexDirection: "row",
		justifyContent: "space-between",
		alignItems: "center",
		marginBottom: 10,
	},
	filterText: {
		fontSize: 14,
		fontFamily: "Poppins-Regular",
		color: "#C7C7CC",
	},
	clearFilterText: {
		fontSize: 14,
		fontFamily: "Poppins-Bold",
		color: "#1EFF00",
	},
	eventList: {
		marginTop: 4,
	},
	eventRow: {
		flexDirection: "row",
		alignItems: "center",
		paddingVertical: 16,
		borderBottomWidth: 1,
		borderBottomColor: "#6A6A72",
		gap: 14,
	},
	dateBox: {
		width: 58,
		height: 58,
		borderRadius: 14,
		backgroundColor: "#340C7F",
		alignItems: "center",
		justifyContent: "center",
	},
	dateDay: {
		fontSize: 20,
		fontFamily: "Poppins-Bold",
		color: "#FFFFFF",
	},
	dateMonth: {
		fontSize: 14,
		fontFamily: "Poppins-Bold",
		color: "#FFFFFF",
	},
	eventInfo: {
		flex: 1,
		gap: 2,
	},
	eventTitle: {
		fontSize: 18,
		fontFamily: "Poppins-Bold",
		color: "#FFFFFF",
	},
	eventMeta: {
		fontSize: 15,
		fontFamily: "Poppins-Regular",
		color: "#D5D5DC",
	},
	goingButton: {
		width: 96,
		paddingVertical: 7,
		borderRadius: 999,
		alignItems: "center",
		justifyContent: "center",
	},
	goingButtonActive: {
		borderWidth: 1.5,
		borderColor: "#1EFF00",
		backgroundColor: "transparent",
	},
	goingButtonInactive: {
		backgroundColor: "#1EFF00",
	},
	goingButtonText: {
		fontSize: 14,
		fontFamily: "Poppins-Bold",
	},
	goingButtonTextActive: {
		color: "#1EFF00",
	},
	goingButtonTextInactive: {
		color: "#FFFFFF",
	},
});
