import { Ionicons } from "@expo/vector-icons";
import { useMemo, useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Calendar, LocaleConfig } from "react-native-calendars";

LocaleConfig.locales["nl"] = {
	monthNames: [
		"Januari", "Februari", "Maart", "April", "Mei", "Juni",
		"Juli", "Augustus", "September", "Oktober", "November", "December",
	],
	monthNamesShort: [
		"Jan", "Feb", "Mrt", "Apr", "Mei", "Jun",
		"Jul", "Aug", "Sep", "Okt", "Nov", "Dec",
	],
	dayNames: [
		"Zondag", "Maandag", "Dinsdag", "Woensdag",
		"Donderdag", "Vrijdag", "Zaterdag",
	],
	dayNamesShort: ["Z", "M", "D", "W", "D", "V", "Z"],
	today: "Vandaag",
};
LocaleConfig.defaultLocale = "nl";

const MONTH_NAMES_NL = [
	"Januari", "Februari", "Maart", "April", "Mei", "Juni",
	"Juli", "Augustus", "September", "Oktober", "November", "December",
];

function formatMonthTitle(monthString) {
	const [year, month] = monthString.split("-").map(Number);
	return `${MONTH_NAMES_NL[month - 1]} ${year}`;
}

function shiftMonth(monthString, delta) {
	const [year, month] = monthString.split("-").map(Number);
	const next = new Date(year, month - 1 + delta, 1);
	const y = next.getFullYear();
	const m = String(next.getMonth() + 1).padStart(2, "0");
	return `${y}-${m}-01`;
}

// maand van vandaag, bv. "2026-12-01"
function thisMonth() {
	const today = new Date();
	return shiftMonth(`${today.getFullYear()}-${today.getMonth() + 1}-01`, 0);
}

export default function ProfileCalendar({ events, selectedDate, onSelectDate }) {
	const [currentMonth, setCurrentMonth] = useState(thisMonth);

	const markedDates = useMemo(() => {
		const marks = {};

		events.forEach((event) => {
			// permanent event zonder datum: niks te kleuren
			if (!event.start_date) return;
			const dateKey = event.start_date.slice(0, 10);
			marks[dateKey] = {
				customStyles: {
					container: {
						backgroundColor: "#1EFF00",
						borderRadius: 20,
						width: 36,
						height: 36,
						alignItems: "center",
						justifyContent: "center",
					},
					text: {
						color: "#FFFFFF",
						fontFamily: "Poppins-Bold",
					},
				},
			};
		});

		if (selectedDate) {
			const existing = marks[selectedDate]?.customStyles || {};
			marks[selectedDate] = {
				customStyles: {
					container: {
						backgroundColor: existing.container?.backgroundColor || "#45219E",
						borderRadius: 20,
						width: 36,
						height: 36,
						alignItems: "center",
						justifyContent: "center",
						borderWidth: 2,
						borderColor: "#FFFFFF",
					},
					text: {
						color: existing.text?.color || "#FFFFFF",
						fontFamily: "Poppins-Bold",
					},
				},
			};
		}

		return marks;
	}, [events, selectedDate]);

	return (
		<View style={styles.wrapper}>
			{/* Navigatie-header buiten de paarse kaart */}
			<View style={styles.externalHeader}>
				<Text style={styles.monthTitle}>{formatMonthTitle(currentMonth)}</Text>
				<View style={styles.arrows}>
					<TouchableOpacity
						style={styles.arrowBtn}
						onPress={() => setCurrentMonth((prev) => shiftMonth(prev, -1))}
						accessibilityLabel="Vorige maand"
					>
						<Ionicons name="chevron-back" size={22} color="#FFFFFF" />
					</TouchableOpacity>
					<TouchableOpacity
						style={styles.arrowBtn}
						onPress={() => setCurrentMonth((prev) => shiftMonth(prev, 1))}
						accessibilityLabel="Volgende maand"
					>
						<Ionicons name="chevron-forward" size={22} color="#FFFFFF" />
					</TouchableOpacity>
				</View>
			</View>

			{/* Paarse kalenderkaart zonder interne header */}
			<View style={styles.calendarCard}>
				<Calendar
					// key laten staan, anders blijft de kalender op de oude maand (hij leest current maar 1 keer)
					key={currentMonth}
					current={currentMonth}
					firstDay={1}
					// anders springt het rooster naar een andere maand als je op een grijze dag tikt, en de titel niet
					disableMonthChange
					hideArrows
					renderHeader={() => null}
					markingType="custom"
					markedDates={markedDates}
					onDayPress={(day) =>
						onSelectDate(selectedDate === day.dateString ? null : day.dateString)
					}
					theme={{
						calendarBackground: "#2E0F78",
						textSectionTitleColor: "#FFFFFF",
						textDayHeaderFontFamily: "Poppins-Regular",
						textDayHeaderFontSize: 14,
						dayTextColor: "#FFFFFF",
						textDayFontFamily: "Poppins-Regular",
						textDayFontSize: 14,
						textDisabledColor: "#7665A8",
						todayTextColor: "#1EFF00",
					}}
				/>
			</View>
		</View>
	);
}

const styles = StyleSheet.create({
	wrapper: {
		marginBottom: 14,
	},
	externalHeader: {
		flexDirection: "row",
		justifyContent: "space-between",
		alignItems: "center",
		paddingHorizontal: 2,
	},
	monthTitle: {
		fontSize: 16,
		fontFamily: "Reservation-Wide",
		color: "#FFFFFF",
	},
	arrows: {
		flexDirection: "row",
		alignItems: "center",
		gap: 24,
		paddingRight: 6,
	},
	arrowBtn: {
		padding: 4,
	},
	calendarCard: {
		backgroundColor: "#2E0F78",
		borderRadius: 20,
		paddingVertical: 10,
		paddingHorizontal: 8,
		overflow: "hidden",
	},
});