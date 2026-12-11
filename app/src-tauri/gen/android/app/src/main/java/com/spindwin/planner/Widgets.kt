package com.spindwin.planner

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.os.Bundle
import android.view.View
import android.widget.RemoteViews
import org.json.JSONObject
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Date
import java.util.Locale

/** Data the page hands over; every widget draws from it. */
object WidgetData {
  private const val PREFS = "widget"
  private val KINDS = listOf(TodayWidget::class.java, NextWidget::class.java, TasksWidget::class.java)

  fun save(context: Context, json: String) {
    context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString("data", json).apply()
    val manager = AppWidgetManager.getInstance(context)
    for (cls in KINDS) {
      val ids = manager.getAppWidgetIds(ComponentName(context, cls))
      if (ids.isEmpty()) continue
      context.sendBroadcast(Intent(context, cls).setAction(AppWidgetManager.ACTION_APPWIDGET_UPDATE).putExtra(AppWidgetManager.EXTRA_APPWIDGET_IDS, ids))
    }
  }

  fun load(context: Context): JSONObject? =
    context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString("data", null)?.let { JSONObject(it) }

  fun endOfToday(): Long = Calendar.getInstance().apply {
    set(Calendar.HOUR_OF_DAY, 23); set(Calendar.MINUTE, 59); set(Calendar.SECOND, 59)
  }.timeInMillis

  fun startOfToday(): Long = Calendar.getInstance().apply {
    set(Calendar.HOUR_OF_DAY, 0); set(Calendar.MINUTE, 0); set(Calendar.SECOND, 0); set(Calendar.MILLISECOND, 0)
  }.timeInMillis

  val time get() = SimpleDateFormat("HH:mm", Locale.getDefault())

  /** Undone tasks due by tonight (or in progress), most important first. */
  fun tasksToday(data: JSONObject): List<String> {
    val end = endOfToday()
    val arr = data.getJSONArray("tasks")
    return (0 until arr.length()).map { arr.getJSONObject(it) }
      .filter { it.getLong("d") <= end }
      .map { (if (it.optInt("p", 2) == 1) "\u25CF  " else "\u25CB  ") + it.getString("t") }
  }

  /** Done/total, only if the page wrote it today (stale counts would lie after midnight). */
  fun progress(data: JSONObject): Pair<Int, Int>? =
    if (data.optLong("day") == startOfToday()) data.optInt("done") to data.optInt("total") else null

  fun fit(lines: List<String>, max: Int, empty: String): String {
    if (lines.isEmpty()) return empty
    val out = if (lines.size > max) lines.take(max - 1) + "+${lines.size - max + 1} more" else lines
    return out.joinToString("\n")
  }
}

/** Shared plumbing: tap opens the app, resizing redraws with more or fewer lines. */
abstract class SpindwinWidget : AppWidgetProvider() {
  abstract fun build(context: Context, data: JSONObject?, lines: Int): RemoteViews

  override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) {
    ids.forEach { draw(context, manager, it) }
  }

  override fun onAppWidgetOptionsChanged(context: Context, manager: AppWidgetManager, id: Int, options: Bundle) {
    draw(context, manager, id)
  }

  private fun draw(context: Context, manager: AppWidgetManager, id: Int) {
    val h = manager.getAppWidgetOptions(id).getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, 110)
    val lines = ((h - 52) / 21).coerceIn(1, 14)
    val views = build(context, WidgetData.load(context), lines)
    val launch = PendingIntent.getActivity(context, 0, Intent(context, MainActivity::class.java), PendingIntent.FLAG_IMMUTABLE)
    views.setOnClickPendingIntent(R.id.widget_root, launch)
    manager.updateAppWidget(id, views)
  }
}

/** Today: date, then events and tasks for the rest of the day. Resizable. */
class TodayWidget : SpindwinWidget() {
  override fun build(context: Context, data: JSONObject?, lines: Int): RemoteViews {
    val v = RemoteViews(context.packageName, R.layout.widget_list)
    v.setTextViewText(R.id.widget_title, SimpleDateFormat("EEEE, d MMM", Locale.getDefault()).format(Date()))
    if (data == null) { v.setTextViewText(R.id.widget_lines, "Open Spindwin to load your day"); return v }
    val now = System.currentTimeMillis()
    val end = WidgetData.endOfToday()
    val t = WidgetData.time
    val arr = data.getJSONArray("events")
    val out = mutableListOf<String>()
    for (i in 0 until arr.length()) {
      val e = arr.getJSONObject(i)
      if (e.getLong("e") <= now || e.getLong("s") > end) continue
      out.add((if (e.getBoolean("all")) "All day" else t.format(Date(e.getLong("s")))) + "  " + e.getString("t"))
    }
    out.addAll(WidgetData.tasksToday(data))
    v.setTextViewText(R.id.widget_lines, WidgetData.fit(out, lines, "Nothing left today"))
    return v
  }
}

/** Tasks: what's left today with a done count. Resizable. */
class TasksWidget : SpindwinWidget() {
  override fun build(context: Context, data: JSONObject?, lines: Int): RemoteViews {
    val v = RemoteViews(context.packageName, R.layout.widget_list)
    if (data == null) {
      v.setTextViewText(R.id.widget_title, "Tasks")
      v.setTextViewText(R.id.widget_lines, "Open Spindwin to load your tasks")
      return v
    }
    val p = WidgetData.progress(data)
    v.setTextViewText(R.id.widget_title, if (p != null && p.second > 0) "Tasks \u00B7 ${p.first} of ${p.second} done" else "Tasks today")
    v.setTextViewText(R.id.widget_lines, WidgetData.fit(WidgetData.tasksToday(data), lines, "All settled \u2713"))
    return v
  }
}

/** Next up: one event, big. Small (2x1) by default. */
class NextWidget : SpindwinWidget() {
  override fun build(context: Context, data: JSONObject?, lines: Int): RemoteViews {
    val v = RemoteViews(context.packageName, R.layout.widget_next)
    val now = System.currentTimeMillis()
    val arr = data?.getJSONArray("events")
    var next: JSONObject? = null
    if (arr != null) for (i in 0 until arr.length()) {
      val e = arr.getJSONObject(i)
      if (!e.getBoolean("all") && e.getLong("e") > now) { next = e; break }
    }
    if (next == null) {
      v.setTextViewText(R.id.widget_label, "Next up")
      v.setTextViewText(R.id.widget_title, if (data == null) "Open Spindwin" else "Nothing on the clock")
      v.setViewVisibility(R.id.widget_when, View.GONE)
      return v
    }
    val s = next.getLong("s")
    val t = WidgetData.time
    val live = s <= now
    val dayDiff = ((s - WidgetData.startOfToday()) / 86_400_000L).toInt()
    val day = when (dayDiff) { 0 -> "Today"; 1 -> "Tomorrow"; else -> SimpleDateFormat("EEE", Locale.getDefault()).format(Date(s)) }
    v.setTextViewText(R.id.widget_label, if (live) "Happening now" else "Next up")
    v.setTextViewText(R.id.widget_title, next.getString("t"))
    v.setViewVisibility(R.id.widget_when, View.VISIBLE)
    v.setTextViewText(R.id.widget_when, if (live) "Until ${t.format(Date(next.getLong("e")))}" else "$day ${t.format(Date(s))}\u2013${t.format(Date(next.getLong("e")))}")
    return v
  }
}
