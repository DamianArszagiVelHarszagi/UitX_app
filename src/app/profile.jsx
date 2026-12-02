import ProfileCalendar from "@/components/ProfileCalendar";
import { Ionicons } from "@expo/vector-icons";
import * as Calendar from "expo-calendar";
import { Link } from "expo-router";
import { useState } from "react";
import {
	Alert,
	ScrollView,
	StyleSheet,
	Text,
	TouchableOpacity,
	View,
} from "react-native";

const MONTHS_SHORT = [
	"JAN", "FEB", "MRT", "APR", "MEI", "JUN",
	"JUL", "AUG", "SEP", "OKT", "NOV", "DEC",
];

// Matches the fields your Laravel API returns so swapping to fetch() later is seamless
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
	const [activeTab, setActiveTab] = useState("upcoming");
	const [selectedDate, setSelectedDate] = useState(null);

	const tabEvents = MOCK_EVENTS.filter((event) =>
		activeTab === "upcoming" ? event.is_going : event.is_saved
	);

	const visibleEvents = selectedDate
		? tabEvents.filter((event) => event.start_date.startsWith(selectedDate))
		: tabEvents;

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
		<ScrollView
			style={styles.container}
			contentContainerStyle={styles.content}
			showsVerticalScrollIndicator={false}
		>
			{/* Header */}
			<View style={styles.header}>
				<Text style={styles.pageTitle}>Profile</Text>
				<Link href="/settings" asChild>
					<TouchableOpacity style={styles.iconButton}>
						<Ionicons name="settings-outline" size={24} color="#1EFF00" />
					</TouchableOpacity>
				</Link>
			</View>

			{/* Avatar & User Info */}
			<View style={styles.profileSection}>
				<View style={styles.avatarWrapper}>
					<View style={styles.avatarPlaceholder} />
					<TouchableOpacity style={styles.editBadge}>
						<Ionicons name="pencil" size={14} color="#1A1A1E" />
					</TouchableOpacity>
				</View>
				<Text style={styles.userName}>Nathan Wouters</Text>
				<Text style={styles.userCity}>Molenbeek</Text>
			</View>

			{/* Interactieve Kalender */}
			<ProfileCalendar
				events={tabEvents}
				selectedDate={selectedDate}
				onSelectDate={setSelectedDate}
			/>

			{/* Tabs: Upcoming / Saved */}
			<View style={styles.tabRow}>
				<TouchableOpacity
					style={[styles.tabButton, activeTab === "upcoming" && styles.tabButtonActive]}
					onPress={() => {
						setActiveTab("upcoming");
						setSelectedDate(null);
					}}
				>
					<Text
						style={[
							styles.tabText,
							activeTab === "upcoming" && styles.tabTextActive,
						]}
					>
						Upcoming
					</Text>
				</TouchableOpacity>

				<TouchableOpacity
					style={[styles.tabButton, activeTab === "saved" && styles.tabButtonActive]}
					onPress={() => {
						setActiveTab("saved");
						setSelectedDate(null);
					}}
				>
					<Text
						style={[
							styles.tabText,
							activeTab === "saved" && styles.tabTextActive,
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
							<View key={event.event_id} style={styles.eventCard}>
								<View style={styles.dateBox}>
									<Text style={styles.dateDay}>{day}</Text>
									<Text style={styles.dateMonth}>{month}</Text>
								</View>

								<View style={styles.eventInfo}>
									<Text style={styles.eventTitle}>{event.title}</Text>
									<Text style={styles.eventMeta}>
										{event.location_name} | {time}
									</Text>
								</View>

								{activeTab === "upcoming" && (
									<View style={styles.goingBadge}>
										<Text style={styles.goingText}>✓ Going</Text>
									</View>
								)}

								<TouchableOpacity
									style={styles.calendarExportButton}
									onPress={() => handleExportToCalendar(event)}
									accessibilityLabel="Zet in agenda"
								>
									<Ionicons name="calendar-outline" size={18} color="#1EFF00" />
								</TouchableOpacity>
							</View>
						);
					})
				)}
			</View>
		</ScrollView>
	);
}

const styles = StyleSheet.create({
	container: {
		flex: 1,
		backgroundColor: "#3B3B40",
	},
	content: {
		paddingTop: 60,
		paddingHorizontal: 20,
		paddingBottom: 110,
	},
	header: {
		flexDirection: "row",
		justifyContent: "space-between",
		alignItems: "center",
		marginBottom: 20,
	},
	pageTitle: {
		fontSize: 28,
		fontFamily: "Poppins-Bold",
		color: "#FFFFFF",
	},
	iconButton: {
		padding: 6,
	},
	profileSection: {
		alignItems: "center",
		marginBottom: 24,
	},
	avatarWrapper: {
		position: "relative",
		marginBottom: 12,
	},
	avatarPlaceholder: {
		width: 96,
		height: 96,
		borderRadius: 48,
		backgroundColor: "#5A5A62",
		borderWidth: 2,
		borderColor: "#2E0F78",
	},
	editBadge: {
		position: "absolute",
		bottom: 0,
		right: 0,
		width: 30,
		height: 30,
		borderRadius: 15,
		backgroundColor: "#1EFF00",
		alignItems: "center",
		justifyContent: "center",
	},
	userName: {
		fontSize: 20,
		fontFamily: "Poppins-Bold",
		color: "#FFFFFF",
	},
	userCity: {
		fontSize: 14,
		fontFamily: "Poppins-Regular",
		color: "#C7C7CC",
	},
	tabRow: {
		flexDirection: "row",
		borderBottomWidth: 1,
		borderColor: "#525259",
		marginBottom: 16,
	},
	tabButton: {
		flex: 1,
		paddingVertical: 10,
		alignItems: "center",
		borderBottomWidth: 2,
		borderBottomColor: "transparent",
	},
	tabButtonActive: {
		borderBottomColor: "#1EFF00",
	},
	tabText: {
		fontSize: 15,
		fontFamily: "Poppins-Regular",
		color: "#B0B0B8",
	},
	tabTextActive: {
		fontFamily: "Poppins-Bold",
		color: "#FFFFFF",
	},
	filterBar: {
		flexDirection: "row",
		justifyContent: "space-between",
		alignItems: "center",
		marginBottom: 12,
	},
	filterText: {
		fontSize: 13,
		fontFamily: "Poppins-Regular",
		color: "#C7C7CC",
	},
	clearFilterText: {
		fontSize: 13,
		fontFamily: "Poppins-Bold",
		color: "#1EFF00",
	},
	eventList: {
		gap: 12,
	},
	emptyText: {
		textAlign: "center",
		fontSize: 14,
		fontFamily: "Poppins-Regular",
		color: "#B0B0B8",
		marginTop: 16,
	},
	eventCard: {
		flexDirection: "row",
		alignItems: "center",
		backgroundColor: "#2E0F78",
		borderRadius: 16,
		padding: 12,
		gap: 10,
	},
	dateBox: {
		width: 48,
		height: 48,
		borderRadius: 12,
		backgroundColor: "#FFFFFF",
		alignItems: "center",
		justifyContent: "center",
	},
	dateDay: {
		fontSize: 16,
		fontFamily: "Poppins-Bold",
		color: "#2E0F78",
		lineHeight: 18,
	},
	dateMonth: {
		fontSize: 11,
		fontFamily: "Poppins-Bold",
		color: "#2E0F78",
	},
	eventInfo: {
		flex: 1,
	},
	eventTitle: {
		fontSize: 15,
		fontFamily: "Poppins-Bold",
		color: "#FFFFFF",
	},
	eventMeta: {
		fontSize: 13,
		fontFamily: "Poppins-Regular",
		color: "#D1C9EB",
	},
	goingBadge: {
		paddingHorizontal: 10,
		paddingVertical: 5,
		borderRadius: 20,
		backgroundColor: "#1EFF00",
	},
	goingText: {
		fontSize: 12,
		fontFamily: "Poppins-Bold",
		color: "#1A1A1E",
	},
	calendarExportButton: {
		width: 34,
		height: 34,
		borderRadius: 17,
		backgroundColor: "rgba(30, 255, 0, 0.14)",
		alignItems: "center",
		justifyContent: "center",
	},
});