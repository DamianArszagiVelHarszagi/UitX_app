import { Ionicons } from "@expo/vector-icons";
import { useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";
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

export default function ProfileCalendar({ events, selectedDate, onSelectDate }) {
	const [visibleMonth, setVisibleMonth] = useState("2026-11-01");

	const changeMonth = (monthOffset) => {
		const [year, month] = visibleMonth.slice(0, 7).split("-").map(Number);
		const nextDate = new Date(year, month - 1 + monthOffset, 1);
		const nextMonth = `${nextDate.getFullYear()}-${String(nextDate.getMonth() + 1).padStart(2, "0")}-01`;
		setVisibleMonth(nextMonth);
		if (selectedDate) onSelectDate(null);
	};

	const markedDates = useMemo(() => {
		const marks = {};

		events.forEach((event) => {
			const dateKey = event.start_date.slice(0, 10); // "YYYY-MM-DD"
			marks[dateKey] = {
				customStyles: {
					container: {
						backgroundColor: "#1EFF00",
						borderRadius: 16,
					},
					text: {
						color: "#1A1A1E",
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
						borderRadius: 16,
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
		<View style={styles.calendarCard}>
			<Calendar
				key={visibleMonth}
				current={visibleMonth}
				firstDay={1}
				enableSwipeMonths
				disableMonthChange={false}
				onPressArrowLeft={(subtractMonth) => subtractMonth?.()}
				onPressArrowRight={(addMonth) => addMonth?.()}
				onMonthChange={(month) => {
					const nextMonth = `${month.year}-${String(month.month).padStart(2, "0")}-01`;
					setVisibleMonth(nextMonth);
					if (selectedDate) onSelectDate(null);
				}}
				renderArrow={(direction) => (
					<Ionicons
						name={direction === "left" ? "chevron-back" : "chevron-forward"}
						size={20}
						color="#1EFF00"
					/>
				)}
				markingType="custom"
				markedDates={markedDates}
				onDayPress={(day) =>
					onSelectDate(selectedDate === day.dateString ? null : day.dateString)
				}
				theme={{
					calendarBackground: "#2E0F78",
					monthTextColor: "#FFFFFF",
					textMonthFontFamily: "Poppins-Bold",
					textMonthFontSize: 16,
					textSectionTitleColor: "#A799D1",
					textDayHeaderFontFamily: "Poppins-Bold",
					textDayHeaderFontSize: 12,
					dayTextColor: "#FFFFFF",
					textDayFontFamily: "Poppins-Regular",
					textDayFontSize: 13,
					textDisabledColor: "#7665A8",
					todayTextColor: "#1EFF00",
					arrowColor: "#1EFF00",
				}}
			/>
		</View>
	);
}

const styles = StyleSheet.create({
	calendarCard: {
		backgroundColor: "#2E0F78",
		borderRadius: 18,
		padding: 10,
		marginBottom: 24,
		overflow: "hidden",
	},
});