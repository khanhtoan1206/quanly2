$(document).ready(function () {
    const isAdminView = $('#add-tour-btn').length > 0;
    const API_URL = "https://6921c4d2512fb4140be148ea.mockapi.io/api/khanhtoan/tour";

    let tours = [];
    let favorites = isAdminView ? [] : (JSON.parse(localStorage.getItem('favoriteTours')) || []);

    const formatVND = price => (typeof price === 'number' && !isNaN(price)) ? price.toLocaleString('vi-VN') + ' VNĐ' : '0 VNĐ';

    if (!isAdminView) {
        const updateLocalStorage = () => {
            localStorage.setItem('favoriteTours', JSON.stringify(favorites));
            renderFavorites();
            updateFavCount();
        };

        const updateFavCount = () => {
            $('#fav-count').text(favorites.length);
        };
    }

    const fetchTours = async () => {
        try {
            const res = await fetch(API_URL);
            tours = await res.json();
            tours = tours.map(t => ({ ...t, id: parseInt(t.id), price: parseFloat(t.price) }));
            applyFilters();
            populateDestinationFilter();
        } catch (err) {
            console.error("Lỗi API:", err);
            $('#tour-list').html(`<div class="col-12 text-center text-danger">Không thể kết nối API.</div>`);
        }
    };

    const saveTour = async (tourData, isEdit) => {
        if (!isAdminView) return;

        const url = isEdit ? `${API_URL}/${tourData.id}` : API_URL;
        const method = isEdit ? "PUT" : "POST";

        try {
            const res = await fetch(url, {
                method,
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(tourData)
            });

            if (!res.ok) throw new Error("Lỗi lưu dữ liệu");

            await fetchTours();
            showToast("Thành công", isEdit ? "Cập nhật tour thành công!" : "Thêm tour mới thành công!");
            $('#tourModal').modal('hide');
        } catch (err) {
            console.error(err);
            showToast("Lỗi", "Không thể lưu tour!", "error");
        }
    };

    const deleteTour = async (id) => {
        if (!isAdminView || !confirm("Bạn chắc chắn muốn xóa?")) return;

        try {
            const res = await fetch(`${API_URL}/${id}`, { method: "DELETE" });
            if (!res.ok) throw new Error("Lỗi xóa");

            if (!isAdminView) favorites = favorites.filter(f => f.id !== id);
            await fetchTours();
            showToast("Đã xóa", "Xóa tour thành công!", "error");
        } catch (err) {
            showToast("Lỗi", "Không thể xóa tour!", "error");
        }
    };

    const renderTours = (list) => {
        const container = $('#tour-list');
        container.empty();
        if (!list.length) {
            container.html(`<div class="col-12 text-center text-muted">Không có tour nào.</div>`);
            return;
        }

        container.addClass('row row-cols-1 row-cols-md-4 g-4');

        list.forEach(tour => {
            const isFav = favorites.some(f => f.id === tour.id);
            const favClass = isFav ? "active" : "";
            const imageSrc = tour.image?.trim() || `https://picsum.photos/400/200?random=${tour.id}`;
            //tour.image là URL ảnh trả về từ API
           //.trim() để xóa khoảng trắng thừa đầu/cuối
            // Dấu ?. (optional chaining) giúp tránh lỗi nếu tour.image bị null hoặc undefined.
            const adminControls = isAdminView ? `
                <div class="mt-3 d-flex justify-content-between">
                    <button class="btn btn-info btn-sm text-white edit-tour-btn" data-id="${tour.id}">Sửa</button>
                    <button class="btn btn-danger btn-sm delete-tour-btn" data-id="${tour.id}">Xóa</button>
                </div>` : '';

            const publicButtons = !isAdminView ? `
                <div class="mt-3 d-flex justify-content-between">
                    <a href="#" class="btn btn-sm btn-outline-primary button-effect detail-btn" data-id="${tour.id}">
                        <i class="fas fa-info-circle"></i> Xem chi tiết
                    </a>
                    <a href="#" class="btn btn-sm btn-success button-effect order-btn" data-id="${tour.id}">
                        <i class="fas fa-shopping-cart"></i> Đặt ngay
                    </a>
                </div>` : '';

            const favButton = !isAdminView ? `
                <button class="favorite-btn btn btn-sm ${favClass}" data-id="${tour.id}">
                    <i class="fas fa-heart"></i>
                </button>` : '';

            container.append(`
                <div class="col tour-card-item" data-id="${tour.id}">
                    <div class="card h-100 tour-card">
                        <img src="${imageSrc}" class="card-img-top" onerror="this.src='https://placehold.co/400x200?text=No+Image'">
                        ${favButton}
                        <div class="card-body">
                            <h5 class="card-title product-title">${tour.title}</h5>
                            <p class="text-muted product-destination">
                                <i class="fas fa-map-marker-alt text-info"></i> ${tour.destination}
                            </p>
                            <p class="product-price"><i class="fas fa-money-bill-wave text-success"></i> <strong>${formatVND(tour.price)}</strong></p>
                            <p class="product-duration"><i class="fas fa-clock text-info"></i> ${tour.duration} ngày</p>
                            <p class="small text-truncate">${tour.description}</p>
                            ${adminControls}
                            ${publicButtons}
                        </div>
                    </div>
                </div>
            `);
        });
    };

    if (!isAdminView) {
        const renderFavorites = () => {
            const list = $('#favorite-list');
            list.empty();
            if (!favorites.length) {
                list.html(`<li class="list-group-item text-center text-muted">Chưa có tour yêu thích</li>`);
                return;
            }
            favorites.forEach(f => {
                const t = tours.find(x => x.id === f.id);
                if (!t) return;
                list.append(`
                    <li class="list-group-item">
                        <div>
                            <strong>${t.title}</strong> - ${t.destination}<br>
                            Giá: ${formatVND(t.price)}
                            <textarea class="form-control form-control-sm mt-2 favorite-note" data-id="${t.id}">${f.note || ""}</textarea>
                        </div>
                        <button class="btn btn-danger btn-sm mt-2 remove-favorite-btn" data-id="${t.id}">Xóa</button>
                    </li>
                `);
            });
        };
    }

    const populateDestinationFilter = () => {
        const destinations = [...new Set(tours.map(t => t.destination))];
        const select = $('#destination-filter');
        select.find("option:not(:first)").remove();
        destinations.forEach(d => select.append(`<option value="${d}">${d}</option>`));
    };

    const applyFilters = () => {
        let filtered = [...tours];
        const name = $('#tour-name-search').val().toLowerCase();
        const duration = parseInt($('#duration-search').val());
        const dest = $('#destination-filter').val();
        const sort = $('#price-filter').val();

        filtered = filtered.filter(t =>
            t.title.toLowerCase().includes(name) &&
            (!duration || t.duration === duration) &&
            (!dest || t.destination === dest)
        );

        if (sort === "asc") filtered.sort((a, b) => a.price - b.price);
        if (sort === "desc") filtered.sort((a, b) => b.price - a.price);

        renderTours(filtered);
    };

    const resetFilters = () => {
        $('#tour-name-search').val('');
        $('#duration-search').val('');
        $('#destination-filter').val('');
        $('#price-filter').val('');
        applyFilters();
    };

    if (isAdminView) {
        $('#tour-form').submit(e => {
            e.preventDefault();
            const id = $('#tour-id').val();
            const isEdit = !!id;
            const imageUrl = $('#tour-image').val() || `https://picsum.photos/400/200?random=${Math.floor(Math.random() * 1000)}`;

            const data = {
                title: $('#tour-title').val(),
                image: imageUrl,
                destination: $('#tour-destination').val(),
                price: parseFloat($('#tour-price').val()) || 0,
                duration: parseInt($('#tour-duration').val()) || 1,
                description: $('#tour-description').val() || "Chưa có mô tả chi tiết cho tour này.",
                createdAt: isEdit ? tours.find(t => t.id == id)?.createdAt : new Date().toISOString()
            };
            if (isEdit) data.id = parseInt(id);
            saveTour(data, isEdit);
        });

        $('#tour-list').on("click", ".edit-tour-btn", function () {
            const id = $(this).data("id");
            const t = tours.find(t => t.id === id);
            $('#tour-id').val(t.id);
            $('#tour-title').val(t.title);
            $('#tour-image').val(t.image);
            $('#tour-destination').val(t.destination);
            $('#tour-price').val(t.price);
            $('#tour-duration').val(t.duration);
            $('#tour-description').val(t.description);
            $('#tourModalLabel').text("Sửa Tour");
            $('#tourModal').modal('show');
        });

        $('#tour-list').on("click", ".delete-tour-btn", function () {
            deleteTour($(this).data("id"));
        });

        $('#tourModal').on("hidden.bs.modal", function () {
            $('#tour-form')[0].reset();
            $('#tour-id').val("");
            $('#tourModalLabel').text("Thêm Tour");
        });
    }

    if (!isAdminView) {
        $('#tour-list').on("click", ".favorite-btn", function (e) {
            e.stopPropagation();
            const id = $(this).data("id");
            const idx = favorites.findIndex(f => f.id === id);

            if (idx !== -1) {
                favorites.splice(idx, 1);
                $(this).removeClass("active");
            } else {
                favorites.push({ id, note: "" });
                $(this).addClass("active");
            }
            updateLocalStorage();
        });

        $('#favorite-list').on("click", ".remove-favorite-btn", function () {
            const id = $(this).data("id");
            favorites = favorites.filter(f => f.id !== id);
            updateLocalStorage();
            renderTours(tours);
        });

        $('#favorite-list').on("change", ".favorite-note", function () {
            const id = $(this).data("id");
            const note = $(this).val();
            const idx = favorites.findIndex(f => f.id === id);
            if (idx !== -1) {
                favorites[idx].note = note;
                updateLocalStorage();
            }
        });

        updateFavCount();
    }

    $('#apply-filter-btn').click(applyFilters);
    $('#reset-filter-btn').click(resetFilters);


    fetchTours();
    function showToast(title, message, type = "success") {
        const header = $('#liveToast .toast-header');
        header.removeClass('bg-success bg-danger bg-info');

        if (type === "success") header.addClass('bg-success');
        if (type === "error") header.addClass('bg-danger');
        if (type === "info") header.addClass('bg-info');

        $('#toast-title').text(title);
        $('#toast-body').text(message);

        const toast = new bootstrap.Toast(document.getElementById("liveToast"));
        toast.show();
    }
});
