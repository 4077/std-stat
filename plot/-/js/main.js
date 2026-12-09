(function (__nodeNs__, __nodeId__) {
    $.widget(__nodeNs__ + "." + __nodeId__, $.ewma.node, {
        options: {},

        __create: function () {
            var w = this;
            var o = w.options;
            var $w = w.element;

            w.bind();
        },

        bind: function () {
            var w = this;
            var o = w.options;
            var $w = w.element;


        },

        renderPlot: function () {
            var w = this;
            var o = w.options;
            var $w = w.element;

            //

            var locale = d3.timeFormatLocale({
                "dateTime":    "%A, %e %B %Y г. %X",
                "date":        "%d.%m.%Y",
                "time":        "%H:%M:%S",
                "periods":     ["AM", "PM"],
                "days":        ["воскресенье", "понедельник", "вторник", "среда", "четверг", "пятница", "суббота"],
                "shortDays":   ["вс", "пн", "вт", "ср", "чт", "пт", "сб"],
                "months":      ["январь", "февраль", "март", "апрель", "май", "июнь", "июль", "август", "сентябрь", "октябрь", "ноябрь", "декабрь"],
                "shortMonths": ["янв", "фев", "мар", "апр", "май", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"]
            });

            var formatMillisecond = locale.format(".%L"),
                formatSecond = locale.format(":%S"),
                formatMinute = locale.format("%I:%M"),
                formatHour = locale.format("%I %p"),
                formatDay = locale.format("%a %d"),
                formatWeek = locale.format("%b %d"),
                formatMonth = locale.format("%B"),
                formatYear = locale.format("%Y");

            function multiFormat(date) {
                return (d3.timeSecond(date) < date ? formatMillisecond
                    : d3.timeMinute(date) < date ? formatSecond
                        : d3.timeHour(date) < date ? formatMinute
                            : d3.timeDay(date) < date ? formatHour
                                : d3.timeMonth(date) < date ? (d3.timeWeek(date) < date ? formatDay : formatWeek)
                                    : d3.timeYear(date) < date ? formatMonth
                                        : formatYear)(date);
            }

            //

            let minDate = null;
            let maxDate = null;
            let minValue = null;
            let maxValue = null;

            for (var seriesName in o.series) {
                var data = o.series[seriesName].data;

                data.forEach(function (d) {
                    var date = new Date(
                        parseInt(d.date.substring(0, 4)),
                        parseInt(d.date.substring(5, 7)) - 1,
                        parseInt(d.date.substring(8, 10)),
                        0, 0, 0
                    );

                    var value = d.value;

                    if (minDate === null || date < minDate) {
                        minDate = date;
                    }

                    if (maxDate === null || date > maxDate) {
                        maxDate = date;
                    }

                    if (minValue === null || value < minValue) {
                        minValue = value;
                    }

                    if (maxValue === null || value > maxValue) {
                        maxValue = value;
                    }
                });
            }

            var plot = d3.select(".plot");

            var width = plot.node().offsetWidth;
            var height = plot.node().offsetHeight;

            var margin = {
                top:    20,
                right:  20,
                bottom: 50,
                left:   50
            };

            var x = d3.scaleTime()
                .range([margin.left, width - margin.right])
                .domain([minDate, maxDate]);

            var y = d3.scaleLinear()
                .range([height - margin.bottom, margin.top])
                .domain([minValue, maxValue]).nice();

            var xAxis = (g, x) => g
                .call(d3.axisBottom(x).ticks(width / 80).tickSizeOuter(0).tickFormat(multiFormat));

            var yAxis = (g, x) => g
                .call(d3.axisLeft(y).ticks(null, "d"));

            var area = (data, x) => d3.area()
                .curve(d3.curveStepAfter)
                .x(d => x(new Date(
                    parseInt(d.date.substring(0, 4)),
                    parseInt(d.date.substring(5, 7)) - 1,
                    parseInt(d.date.substring(8, 10)),
                    0, 0, 0
                )))
                .y0(y(0))
                .y1(d => y(d.value))
                (data);

            var svg = plot.append("svg")
                .attr("viewBox", [0, 0, width, height])
                .attr("width", width)
                .attr("height", height)
                .attr("style", "max-width: 100%; height: auto;");

            svg.append("clipPath")
                .attr("id", "clip")
                .append("rect")
                .attr("x", margin.left)
                .attr("y", margin.top)
                .attr("width", width - margin.left - margin.right)
                .attr("height", height - margin.top - margin.bottom);

            // grid

            var xGrid = d3.axisBottom(x)
                .ticks(width / 80)
                .tickSize(-height + margin.top + margin.bottom)
                .tickFormat("");

            var yGrid = d3.axisLeft(y)
                .ticks(null)
                .tickSize(-width + margin.left + margin.right)
                .tickFormat("");

            svg.append("g")
                .attr("class", "grid x")
                .attr("transform", `translate(0,${height - margin.bottom})`)
                .call(xGrid);

            svg.append("g")
                .attr("class", "grid y")
                .attr("transform", `translate(${margin.left},0)`)
                .call(yGrid);

            // path

            var index = 0;

            for (var seriesName in o.series) {
                var data = o.series[seriesName].data;

                p(o.series[seriesName]);

                svg.append("path")
                    .attr("id", "path_" + index)
                    .attr("clip-path", "url(#clip)")
                    // .attr("stroke", `hsl(${index * 40}, 75%, 50%)`)
                    .attr("stroke", o.series[seriesName].color)
                    .attr("fill", o.series[seriesName].fill)
                    .attr("d", area(data, x));

                index++;
            }

            // axis

            var gx = svg.append("g")
                .attr("class", "axis")
                .attr("transform", `translate(0,${height - margin.bottom})`)
                .call(xAxis, x);

            var gy = svg.append("g")
                .attr("class", "axis")
                .attr("transform", `translate(${margin.left},0)`)
                .call(yAxis, y)
                .call(g => g.select(".domain").remove())
                .call(g => g.select(".tick:last-of-type text").clone());

            // zoom

            function zoomed(event) {
                let xz = event.transform.rescaleX(x);
                var index = 0;

                for (var seriesName in o.series) {
                    var data = o.series[seriesName].data;

                    svg.selectAll(`[id=path_${index}]`).attr("d", area(data, xz));

                    index++;
                }

                gx.call(xAxis, xz);

                svg.select(".grid.x")
                    .attr("transform", `translate(0,${height - margin.bottom})`)
                    .call(xGrid.scale(xz));
            }

            var zoom = d3.zoom()
                .scaleExtent([1, 100])
                .extent([[margin.left, 0], [width - margin.right, height]])
                .translateExtent([[margin.left, -Infinity], [width - margin.right, Infinity]])
                .on("zoom", zoomed);

            svg.call(zoom).call(zoom.scaleTo, 4, [x(new Date()), 0]);

            return svg.node();
        },
    });
})(__nodeNs__, __nodeId__);
