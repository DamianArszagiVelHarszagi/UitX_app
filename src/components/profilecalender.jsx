import { Image } from "expo-image";
import { useState } from "react";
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

function thisMonth() {
	const today = new Date();
	return shiftMonth(`${today.getFullYear()}-${today.getMonth() + 1}-01`, 0);
}

export default function ProfileCalendar({ events, selectedDate, onSelectDate }) {
	const [currentMonth, setCurrentMonth] = useState(thisMonth);

	const markedDates = {};

	events.forEach((event) => {
		if (!event.start_date) return;
		markedDates[event.start_date.slice(0, 10)] = {
			customStyles: {
				container: {
					backgroundColor: "#1EFF00",
					borderRadius: 18,
					width: 36,
					height: 36,
					alignItems: "center",
					justifyContent: "center",
				},
				text: {
					color: "#340C7F",
					fontFamily: "Poppins-Bold",
				},
			},
		};
	});

	if (selectedDate) {
		const existing = markedDates[selectedDate]?.customStyles;
		markedDates[selectedDate] = {
			customStyles: {
				container: {
					backgroundColor: existing ? "#1EFF00" : "#340C7F",
					borderRadius: 18,
					width: 36,
					height: 36,
					alignItems: "center",
					justifyContent: "center",
					borderWidth: 2,
					borderColor: "#FFFFFF",
				},
				text: {
					color: existing ? "#340C7F" : "#FFFFFF",
					fontFamily: "Poppins-Bold",
				},
			},
		};
	}

	return (
		<View style={styles.wrapper}>
			<View style={styles.externalHeader}>
				<Text style={styles.monthTitle}>{formatMonthTitle(currentMonth)}</Text>
				<View style={styles.arrows}>
					<TouchableOpacity
						onPress={() => setCurrentMonth((prev) => shiftMonth(prev, -1))}
						hitSlop={16}
						accessibilityRole="button"
						accessibilityLabel="Vorige maand"
					>
						<Image
							source={require("@/assets/icons/chevron_right_green.svg")}
							style={[styles.arrow, styles.arrowLeft]}
						/>
					</TouchableOpacity>
					<TouchableOpacity
						onPress={() => setCurrentMonth((prev) => shiftMonth(prev, 1))}
						hitSlop={16}
						accessibilityRole="button"
						accessibilityLabel="Volgende maand"
					>
						<Image source={require("@/assets/icons/chevron_right_green.svg")} style={styles.arrow} />
					</TouchableOpacity>
				</View>
			</View>

			<View style={styles.calendarCard}>
				<Calendar
					key={currentMonth}
					current={currentMonth}
					firstDay={1}
					disableMonthChange
					hideArrows
					renderHeader={() => null}
					markingType="custom"
					markedDates={markedDates}
					onDayPress={(day) =>
						onSelectDate(selectedDate === day.dateString ? null : day.dateString)
					}
					theme={{
						calendarBackground: "#340C7F",
						textSectionTitleColor: "#FFFFFF",
						textDayHeaderFontFamily: "Poppins-Regular",
						textDayHeaderFontSize: 14,
						dayTextColor: "#FFFFFF",
						textDayFontFamily: "Poppins-Regular",
						textDayFontSize: 14,
						textDisabledColor: "#FFFFFF",
						todayTextColor: "#1EFF00",
					}}
				/>
			</View>
		</View>
	);
}

const styles = StyleSheet.create({
	wrapper: {
		gap: 16,
		marginBottom: 32,
	},
	externalHeader: {
		flexDirection: "row",
		justifyContent: "space-between",
		alignItems: "center",
	},
	monthTitle: {
		fontSize: 16,
		fontFamily: "Reservation-Wide",
		color: "#FFFFFF",
	},
	arrows: {
		flexDirection: "row",
		alignItems: "center",
		gap: 32,
	},
	arrow: {
		width: 10,
		height: 17,
	},
	arrowLeft: {
		transform: [{ scaleX: -1 }],
	},
	calendarCard: {
		backgroundColor: "#340C7F",
		borderRadius: 20,
		paddingVertical: 8,
		paddingHorizontal: 8,
		overflow: "hidden",
	},
});