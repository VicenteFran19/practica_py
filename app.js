(function () {
  angular.module('agendaApp', []).controller('AgendaController', function ($http, $filter) {
    var vm = this;
    vm.weekdays = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
    vm.view = 'month';
    vm.cursor = new Date();
    vm.events = [];
    vm.eventsByDate = {};
    vm.visibleSlots = [];
    vm.monthCells = [];
    vm.showForm = false;
    vm.form = {};

    vm.changeView = function (view) {
      vm.view = view;
      refreshCalendar();
    };

    vm.previous = function () {
      if (vm.view === 'month') vm.cursor.setMonth(vm.cursor.getMonth() - 1);
      else vm.cursor.setDate(vm.cursor.getDate() - (vm.view === 'week' ? 7 : 1));
      refreshCalendar();
    };

    vm.next = function () {
      if (vm.view === 'month') vm.cursor.setMonth(vm.cursor.getMonth() + 1);
      else vm.cursor.setDate(vm.cursor.getDate() + (vm.view === 'week' ? 7 : 1));
      refreshCalendar();
    };

    vm.openAdd = function () {
      vm.form = { title: '', date: formatDateInput(new Date()), time: '' };
      vm.showForm = true;
    };

    vm.openAddFromDate = function (date) {
      vm.form = { title: '', date: formatDateInput(date), time: '' };
      vm.showForm = true;
    };

    vm.closeForm = function () {
      vm.showForm = false;
    };

    vm.saveEvent = function () {
      vm.events.push({
        id: Date.now(),
        title: vm.form.title,
        date: vm.form.date,
        time: vm.form.time,
        done: false
      });
      persist();
      vm.closeForm();
      refreshCalendar();
    };

    vm.toggleDone = function (event) {
      event.done = !event.done;
      persist();
      refreshCalendar();
    };

    vm.getEventClass = function (event) {
      if (event.done) return 'status-done';
      if (isOverdue(event)) return 'status-overdue';
      return 'status-scheduled';
    };

    vm.dateKey = function (d) {
      return $filter('date')(d, 'yyyy-MM-dd');
    };

    vm.getRangeTitle = function () {
      if (vm.view === 'month') return $filter('date')(vm.cursor, 'MMMM yyyy');
      if (vm.view === 'day') return $filter('date')(vm.cursor, "EEEE d 'de' MMMM");
      var start = startOfWeek(vm.cursor);
      var end = new Date(start);
      end.setDate(end.getDate() + 6);
      return $filter('date')(start, 'd MMM') + ' - ' + $filter('date')(end, 'd MMM yyyy');
    };

    function isOverdue(event) {
      var now = new Date();
      var due = new Date(event.date + 'T' + (event.time || '23:59'));
      return !event.done && due < now;
    }

    function startOfWeek(date) {
      var d = new Date(date);
      var day = d.getDay() || 7;
      d.setDate(d.getDate() - day + 1);
      d.setHours(0, 0, 0, 0);
      return d;
    }

    function buildMonth() {
      vm.monthCells = [];
      var first = new Date(vm.cursor.getFullYear(), vm.cursor.getMonth(), 1);
      var start = startOfWeek(first);
      for (var i = 0; i < 42; i++) {
        var date = new Date(start);
        date.setDate(start.getDate() + i);
        vm.monthCells.push({
          date: date,
          inMonth: date.getMonth() === vm.cursor.getMonth(),
          isToday: vm.dateKey(date) === vm.dateKey(new Date())
        });
      }
    }

    function buildList() {
      vm.visibleSlots = [];
      var total = vm.view === 'week' ? 7 : 1;
      var start = vm.view === 'week' ? startOfWeek(vm.cursor) : new Date(vm.cursor);
      for (var i = 0; i < total; i++) {
        var date = new Date(start);
        date.setDate(start.getDate() + i);
        vm.visibleSlots.push({
          date: date,
          label: $filter('date')(date, 'EEEE d MMMM'),
          isToday: vm.dateKey(date) === vm.dateKey(new Date())
        });
      }
    }

    function regroupEvents() {
      vm.eventsByDate = {};
      vm.events
        .sort(function (a, b) {
          var aStamp = new Date(a.date + 'T' + (a.time || '23:59')).getTime();
          var bStamp = new Date(b.date + 'T' + (b.time || '23:59')).getTime();
          return aStamp - bStamp;
        })
        .forEach(function (event) {
          if (!vm.eventsByDate[event.date]) vm.eventsByDate[event.date] = [];
          vm.eventsByDate[event.date].push(event);
        });
    }

    function persist() {
      localStorage.setItem('agenda_events', JSON.stringify(vm.events));
    }

    function formatDateInput(date) {
      return $filter('date')(date, 'yyyy-MM-dd');
    }

    function refreshCalendar() {
      regroupEvents();
      buildMonth();
      buildList();
    }

    function load() {
      var local = localStorage.getItem('agenda_events');
      if (local) {
        vm.events = JSON.parse(local);
        refreshCalendar();
        return;
      }

      $http.get('db.json').then(function (response) {
        vm.events = response.data.events || [];
        persist();
        refreshCalendar();
      });
    }

    load();
  });
})();
