(function(){
  var amountEl = document.getElementById('f-amount');
  var rateEl = document.getElementById('f-rate');
  var fromEl = document.getElementById('f-fromdate');
  var toEl = document.getElementById('f-todate');
  var calcBtn = document.getElementById('calc-btn');
  var errorMsg = document.getElementById('error-msg');
  var toggleBtns = document.querySelectorAll('.type-toggle button');

  var interestType = 'simple';

  function fmt(n){
    return 'Rs.' + n.toLocaleString('en-IN', {maximumFractionDigits: 2, minimumFractionDigits: 2});
  }

  toggleBtns.forEach(function(btn){
    btn.addEventListener('click', function(){
      toggleBtns.forEach(function(b){ b.classList.remove('active'); });
      btn.classList.add('active');
      interestType = btn.dataset.type;
    });
  });

  function showError(msg){
    errorMsg.textContent = msg;
    errorMsg.style.display = 'block';
  }
  function clearError(){
    errorMsg.style.display = 'none';
  }

  function calculate(){
    clearError();

    var P = parseFloat(amountEl.value);
    var rate = parseFloat(rateEl.value);
    var fromVal = fromEl.value;
    var toVal = toEl.value;

    if (!P || P <= 0){
      showError('Please enter a valid amount.');
      return;
    }
    if (rate === undefined || isNaN(rate) || rate < 0){
      showError('Please enter a valid rate.');
      return;
    }
    if (!fromVal || !toVal){
      showError('Please pick both a from date and a to date.');
      return;
    }

    var fromDate = new Date(fromVal + 'T00:00:00');
    var toDate = new Date(toVal + 'T00:00:00');

    if (toDate <= fromDate){
      showError('"To date" must be after "From date".');
      return;
    }

    // Walk the calendar month by month (Feb, 30-day and 31-day months all
    // count as ONE month each) instead of dividing total days by 30.
    // addMonthsClamped mimics how banks count "months elapsed" — e.g. Jan 31
    // + 1 month = Feb 28 (clamped, since Feb has no 31st).
    function addMonthsClamped(date, n){
      var d = new Date(date.getFullYear(), date.getMonth() + n, 1);
      var daysInTargetMonth = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
      d.setDate(Math.min(date.getDate(), daysInTargetMonth));
      return d;
    }

    var wholeMonths = 0;
    while (true){
      var candidate = addMonthsClamped(fromDate, wholeMonths + 1);
      if (candidate > toDate) break;
      wholeMonths++;
    }
    var cursor = addMonthsClamped(fromDate, wholeMonths);
    var msPerDay = 1000 * 60 * 60 * 24;
    var leftoverDays = Math.round((toDate - cursor) / msPerDay); // days left after the last full month
    var totalDays = Math.round((toDate - fromDate) / msPerDay);

    var monthlyRate = rate / 100;
    var dailyRate = monthlyRate / 30; // used only to charge for the leftover partial days

    var interest, total;
    if (interestType === 'simple'){
      var wholeMonthInterest = P * monthlyRate * wholeMonths;
      var leftoverInterest = P * dailyRate * leftoverDays;
      interest = wholeMonthInterest + leftoverInterest;
      total = P + interest;
    } else {
      var balance = P;
      for (var i = 0; i < wholeMonths; i++){
        balance += balance * monthlyRate;
      }
      balance += balance * dailyRate * leftoverDays;
      total = balance;
      interest = total - P;
    }

    document.getElementById('s-amount').textContent = fmt(P);
    document.getElementById('s-interest').textContent = fmt(interest);
    document.getElementById('s-total').textContent = fmt(total);

    var parts = [];
    if (wholeMonths) parts.push(wholeMonths + ' full month' + (wholeMonths > 1 ? 's' : ''));
    if (leftoverDays) parts.push(leftoverDays + ' extra day' + (leftoverDays > 1 ? 's' : ''));
    if (parts.length === 0) parts.push('0 days');

    document.getElementById('s-duration').textContent =
      'Period: ' + parts.join(' + ') + ' (' + totalDays + ' total days, by calendar) — ' +
      (interestType === 'simple' ? 'Simple' : 'Compound') + ' interest';
  }

  calcBtn.addEventListener('click', calculate);
})();
