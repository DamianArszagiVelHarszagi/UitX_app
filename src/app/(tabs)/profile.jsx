import ProfileCalendar from "@/components/profilecalender";
import SmallHeader from "@/components/smallheader";
import { Ionicons } from "@expo/vector-icons";
import * as Calendar from "expo-calendar";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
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

const MOCK_EVENTS = [
	{
		event_id: "1",
		title: "Disco party",
		location_name: "Anderlecht",
		start_date: "2026-11-05T19:30:00",
		end_date: "2026-11-05T23:00:00",
		is_going: true,
		is_saved: true,
	},
	{
		event_id: "2",
		title: "Car expo",
		location_name: "Saint-Gilles",
		start_date: "2026-11-14T16:30:00",
		end_date: "2026-11-14T19:30:00",
		is_going: true,
		is_saved: true,
	},
];

function formatEventDate(isoString) {
	const date = new Date(isoString);
	const day = String(date.getDate()).padStart(2, "0");
	const month = MONTHS_SHORT[date.getMonth()];
	const hours = String(date.getHours()).padStart(2, "0");
	const minutes = String(date.getMinutes()).padStart(2, "0");
	return { day, month, time: `${hours}:${minutes}` };
}

export default function ProfileScreen() {
	const router = useRouter();
	const insets = useSafeAreaInsets();
	const [activeTab, setActiveTab] = useState("upcoming");
	const [selectedDate, setSelectedDate] = useState(null);
	const [events, setEvents] = useState(MOCK_EVENTS);

	const tabEvents = events.filter((event) =>
		activeTab === "upcoming" ? event.is_going : event.is_saved
	);

	const visibleEvents = selectedDate
		? tabEvents.filter((event) => event.start_date.startsWith(selectedDate))
		: tabEvents;

	function handleToggleGoing(eventId) {
		setEvents((prev) =>
			prev.map((ev) =>
				ev.event_id === eventId ? { ...ev, is_going: !ev.is_going } : ev
			)
		);
	}

	async function handleExportToCalendar(event) {
		try {
			await Calendar.createEventInCalendarAsync({
				title: event.title,
				startDate: new Date(event.start_date),
				endDate: new Date(event.end_date),
				location: event.location_name,
				notes: "Toegevoegd via UitX",
			});
		} catch (error) {
			Alert.alert(
				"Agenda niet beschikbaar",
				"Kon de agenda-app op dit toestel niet openen."
			);
		}
	}


	return (
		<View style={styles.screen}>
			<SmallHeader
				title="Profile"
				actionHref="/settings"
				actionIcon={require("@/assets/icons/settings_white.svg")}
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
				{/* Avatar & User Info */}
		<View style={styles.profileSection}>
		<View style={styles.avatarWrapper}>
			<Image
				source={require("@/assets/images/avatar_placeholder.jpg")}
				style={styles.avatar}
				contentFit="cover"
			/>
			<TouchableOpacity style={styles.editBadge} accessibilityLabel="Profiel bewerken">
				<Ionicons name="pencil" size={14} color="#FFFFFF" />
			</TouchableOpacity>
	   </View>

	   <View style={styles.userInfo}>
			<Text style={styles.userName}>Nathan wouters</Text>
			<Text style={styles.userCity}>Molenbeek</Text>
	   </View>
	   </View>

				{/* Interactieve Kalender */}
				<ProfileCalendar
					events={tabEvents}
					selectedDate={selectedDate}
					onSelectDate={setSelectedDate}
				/>

{/* Tabs: Upcoming / Saved */}
<View style={styles.tabContainer}>
	<TouchableOpacity
		style={[
			styles.tabPill,
			activeTab === "upcoming"
				? styles.tabPillActive
				: styles.tabPillInactive,
		]}
		onPress={() => {
			setActiveTab("upcoming");
			setSelectedDate(null);
		}}
	>
		<Text
			style={[
				styles.tabText,
				activeTab === "upcoming"
					? styles.tabTextActive
					: styles.tabTextInactive,
			]}
		>
			Upcoming
		</Text>
	</TouchableOpacity>

	<TouchableOpacity
		style={[
			styles.tabPill,
			activeTab === "saved" ? styles.tabPillActive : styles.tabPillInactive,
		]}
		onPress={() => {
			setActiveTab("saved");
			setSelectedDate(null);
		}}
	>
		<Text
			style={[
				styles.tabText,
				activeTab === "saved" ? styles.tabTextActive : styles.tabTextInactive,
			]}
		>
			Saved
		</Text>
	</TouchableOpacity>
</View>

{/* Actieve datumfilter badge */}
{selectedDate && (
	<View style={styles.filterBar}>
		<Text style={styles.filterText}>Datum: {selectedDate}</Text>
		<TouchableOpacity onPress={() => setSelectedDate(null)}>
			<Text style={styles.clearFilterText}>Toon alles</Text>
		</TouchableOpacity>
	</View>
)}

{/* Event lijst */}
<View style={styles.eventList}>
	{visibleEvents.length === 0 ? (
		<Text style={styles.emptyText}>Geen activiteiten op deze datum.</Text>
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
							{event.location_name} | {time}
						</Text>
					</TouchableOpacity>

					<TouchableOpacity
						style={[
							styles.goingButton,
							event.is_going
								? styles.goingButtonActive
								: styles.goingButtonInactive,
						]}
						onPress={() => handleToggleGoing(event.event_id)}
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
			</ScrollView>
		</View>
	);
}

const styles = StyleSheet.create({
	screen: {
		flex: 1,
		backgroundColor: "#3B3B40",
	},
	container: {
		flex: 1,
	},
	content: {
		paddingHorizontal: 20,
		paddingBottom: 110,
	},
	profileSection: {
		flexDirection: "row",
		alignItems: "center",
		gap: 18,
		marginBottom: 24,
	},
	avatarWrapper: {
		position: "relative",
	},
	avatar: {
		width: 88,
		height: 88,
		borderRadius: 44,
		backgroundColor: "#5A5A62",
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
		gap: 4,
	},
	userName: {
		fontSize: 22,
		fontFamily: "Reservation-Wide",
		fontWeight: "bold",
		color: "#FFFFFF",
	},
	userCity: {
		fontSize: 16,
		fontFamily: "Roboto",
		color: "#E0E0E5",
	},
	tabContainer: {
		flexDirection: "row",
		backgroundColor: "#2E0F78",
		borderRadius: 999,
		padding: 6,
		gap: 40,
		marginBottom: 18,
	},
	tabPill: {
		flex: 1,
		paddingVertical: 10,
		borderRadius: 999,
		alignItems: "center",
		justifyContent: "center",
	},
	tabPillActive: {
		backgroundColor: "#3B3B40",
		borderWidth: 1.5,
		borderColor: "#1EFF00",
	},
	tabPillInactive: {
		backgroundColor: "#1EFF00",
	},
	tabText: {
		fontSize: 16,
		fontFamily: "Roboto",
	},
	tabTextActive: {
		color: "#1EFF00",
		fontWeight: "600",
	},
	tabTextInactive: {
		color: "#FFFFFF",
		fontWeight: "700",
	},
	filterBar: {
		flexDirection: "row",
		justifyContent: "space-between",
		alignItems: "center",
		marginBottom: 10,
	},
	filterText: {
		fontSize: 13,
		fontFamily: "Roboto",
		color: "#C7C7CC",
	},
	clearFilterText: {
		fontSize: 13,
		fontFamily: "Roboto",
		fontWeight: "700",
		color: "#1EFF00",
	},
	eventList: {
		marginTop: 4,
	},
	emptyText: {
		textAlign: "center",
		fontSize: 14,
		fontFamily: "Roboto",
		color: "#B0B0B8",
		marginTop: 16,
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
		backgroundColor: "#2E0F78",
		alignItems: "center",
		justifyContent: "center",
	},
	dateDay: {
		fontSize: 20,
		fontFamily: "Roboto",
		fontWeight: "700",
		color: "#FFFFFF",
		lineHeight: 22,
	},
	dateMonth: {
		fontSize: 12,
		fontFamily: "Roboto",
		fontWeight: "600",
		color: "#FFFFFF",
	},
	eventInfo: {
		flex: 1,
		gap: 2,
	},
	eventTitle: {
		fontSize: 18,
		fontFamily: "Roboto",
		fontWeight: "700",
		color: "#FFFFFF",
	},
	eventMeta: {
		fontSize: 15,
		fontFamily: "Roboto",
		color: "#D5D5DC",
	},
	goingOutlineBadge: {
		paddingHorizontal: 14,
		paddingVertical: 6,
		borderRadius: 999,
		borderWidth: 1.5,
		borderColor: "#1EFF00",
		backgroundColor: "transparent",
	},
	goingOutlineText: {
		fontSize: 13,
		fontFamily: "Roboto",
		fontWeight: "600",
		color: "#1EFF00",
	},
	calendarExportButton: {
		width: 34,
		height: 34,
		borderRadius: 17,
		backgroundColor: "rgba(30, 255, 0, 0.12)",
		alignItems: "center",
		justifyContent: "center",
	},
	goingButton: {
		width: 96, // pas deze breedte aan naar wens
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
		fontSize: 13,
		fontFamily: "Roboto",
		fontWeight: "700",
	},
	goingButtonTextActive: {
		color: "#1EFF00",
	},
	goingButtonTextInactive: {
		color: "#FFFFFF",
	},
});